export type ScenePhase = 'approaching' | 'scanning' | 'matched' | 'denied' | 'passing' | 'retreating';
export type SceneDirection = 'IN' | 'OUT';
export type LaneId = 1 | 2 | 3;

export interface LaneGeometry {
  id: LaneId;
  // Center X / bottom floor Y at far back of corridor (percentage of 16:9 image)
  backX: number;
  backY: number;
  // Center X / bottom floor Y right at the turnstile sensor line
  gateX: number;
  gateY: number;
  // Center X / bottom floor Y in the near foreground
  frontX: number;
  frontY: number;
  // Exact stainless-steel turnstile pedestal top bar coordinates (for LED strips & flaps)
  leftPostX: number;
  rightPostX: number;
  gateTopY: number;
  gateMidY: number;
}

/**
 * Calibrated directly against src/assets/images/cam_exit_corridor_1797623461277.jpg
 * (16:9 native aspect ratio, 5 stainless-steel pedestals forming 4 lanes).
 */
export const CORRIDOR_LANES: Record<LaneId, LaneGeometry> = {
  1: {
    id: 1,
    backX: 46.2,
    backY: 60.4,
    gateX: 40.3,
    gateY: 70.0,
    frontX: 34.5,
    frontY: 96.5,
    leftPostX: 35.8,
    rightPostX: 44.7,
    gateTopY: 53.6,
    gateMidY: 61.8,
  },
  2: {
    id: 2,
    backX: 48.6,
    backY: 60.4,
    gateX: 48.3,
    gateY: 70.0,
    frontX: 48.0,
    frontY: 96.5,
    leftPostX: 44.7,
    rightPostX: 51.8,
    gateTopY: 53.6,
    gateMidY: 61.8,
  },
  3: {
    id: 3,
    backX: 53.0,
    backY: 60.4,
    gateX: 55.4,
    gateY: 70.0,
    frontX: 60.6,
    frontY: 96.5,
    leftPostX: 51.8,
    rightPostX: 59.0,
    gateTopY: 53.6,
    gateMidY: 61.8,
  },
};

export interface MotionFrame {
  phase: ScenePhase;
  /** Foot anchor X in percentage of the 16:9 stage */
  x: number;
  /** Foot anchor Y in percentage of the 16:9 stage */
  y: number;
  /** Perspective height scale (0.44 far away -> 1.38 foreground) */
  scale: number;
  /** Figure opacity for smooth entrance/exit fades */
  opacity: number;
  /** Whether feet/arms are actively stepping */
  isWalking: boolean;
  /** Whether the person is facing toward the camera (true) or away (false) */
  facingCamera: boolean;
  /** 0 = closed turnstile glass, 1 = fully open */
  gateOpen: number;
  /** 0..1 visibility of face bounding box */
  boxOpacity: number;
  /** 0..1 visibility of matched/denied identity card */
  cardOpacity: number;
  /** Dynamic confidence score displayed during scanning */
  displayConfidence: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Computes exact grounded position, perspective scale, gate flap opening, and
 * locked face-detection state for a single cycle progress `t` in [0, 1].
 */
export function computeMotionFrame(
  t: number,
  lane: LaneGeometry,
  direction: SceneDirection,
  isUnknown: boolean,
  targetConfidence: number
): MotionFrame {
  const p = clamp01(t);

  // Depth parameter u: 0 = far back corridor, 0.42 = right at turnstile gate, 1 = near foreground
  let u: number;
  let phase: ScenePhase;
  let isWalking = true;
  let facingCamera = direction === 'IN';
  let gateOpen = 0;
  let boxOpacity = 0;
  let cardOpacity = 0;
  let opacity = 1;
  let displayConfidence = 0;

  if (isUnknown) {
    // Unknown visitor walks up to the gate, gets scanned & rejected, pauses, then turns back
    if (p < 0.30) {
      phase = 'approaching';
      u = lerp(0.0, 0.38, easeOutCubic(p / 0.30));
      opacity = clamp01(p / 0.08);
      boxOpacity = p > 0.14 ? clamp01((p - 0.14) / 0.12) : 0;
      displayConfidence = Math.round(lerp(18, 39, p / 0.30));
    } else if (p < 0.54) {
      phase = 'scanning';
      u = lerp(0.38, 0.40, (p - 0.30) / 0.24);
      isWalking = false;
      boxOpacity = 1;
      displayConfidence = Math.round(lerp(39, targetConfidence, (p - 0.30) / 0.24) * 10) / 10;
    } else if (p < 0.78) {
      phase = 'denied';
      u = 0.40;
      isWalking = false;
      boxOpacity = 1;
      cardOpacity = clamp01((p - 0.54) / 0.08);
      displayConfidence = targetConfidence;
    } else {
      phase = 'retreating';
      const q = (p - 0.78) / 0.22;
      u = lerp(0.40, 0.0, easeInOutQuad(q));
      facingCamera = false;
      boxOpacity = 1 - clamp01(q / 0.35);
      cardOpacity = 1 - clamp01(q / 0.25);
      opacity = p > 0.90 ? clamp01((1 - p) / 0.10) : 1;
      displayConfidence = targetConfidence;
    }
  } else if (direction === 'IN') {
    // Employee arrives from far glass corridor -> scanned at turnstile -> gate opens -> walks forward
    if (p < 0.28) {
      phase = 'approaching';
      u = lerp(0.0, 0.36, p / 0.28);
      opacity = clamp01(p / 0.08);
      boxOpacity = p > 0.12 ? clamp01((p - 0.12) / 0.12) : 0;
      displayConfidence = Math.round(lerp(24, 52, p / 0.28));
    } else if (p < 0.52) {
      phase = 'scanning';
      u = lerp(0.36, 0.40, (p - 0.28) / 0.24);
      isWalking = false;
      boxOpacity = 1;
      displayConfidence = Math.round(lerp(52, targetConfidence, (p - 0.28) / 0.24) * 10) / 10;
    } else if (p < 0.72) {
      phase = 'matched';
      u = lerp(0.40, 0.54, (p - 0.52) / 0.20);
      gateOpen = easeOutCubic((p - 0.52) / 0.10);
      boxOpacity = 1;
      cardOpacity = clamp01((p - 0.52) / 0.07);
      displayConfidence = targetConfidence;
    } else {
      phase = 'passing';
      const q = (p - 0.72) / 0.28;
      u = lerp(0.54, 1.0, easeInOutQuad(q));
      gateOpen = q > 0.72 ? 1 - easeOutCubic((q - 0.72) / 0.28) : 1;
      boxOpacity = 1 - clamp01((q - 0.42) / 0.28);
      cardOpacity = 1 - clamp01((q - 0.32) / 0.24);
      opacity = p > 0.90 ? clamp01((1 - p) / 0.10) : 1;
      displayConfidence = targetConfidence;
    }
  } else {
    // Employee departs from foreground -> scanned at turnstile -> gate opens -> walks away into corridor
    if (p < 0.28) {
      phase = 'approaching';
      u = lerp(1.0, 0.56, p / 0.28);
      opacity = clamp01(p / 0.08);
      boxOpacity = p > 0.12 ? clamp01((p - 0.12) / 0.12) : 0;
      displayConfidence = Math.round(lerp(28, 56, p / 0.28));
    } else if (p < 0.52) {
      phase = 'scanning';
      u = lerp(0.56, 0.49, (p - 0.28) / 0.24);
      isWalking = false;
      boxOpacity = 1;
      displayConfidence = Math.round(lerp(56, targetConfidence, (p - 0.28) / 0.24) * 10) / 10;
    } else if (p < 0.72) {
      phase = 'matched';
      u = lerp(0.49, 0.30, (p - 0.52) / 0.20);
      gateOpen = easeOutCubic((p - 0.52) / 0.10);
      boxOpacity = 1;
      cardOpacity = clamp01((p - 0.52) / 0.07);
      displayConfidence = targetConfidence;
    } else {
      phase = 'passing';
      const q = (p - 0.72) / 0.28;
      u = lerp(0.30, 0.0, easeInOutQuad(q));
      gateOpen = q > 0.65 ? 1 - easeOutCubic((q - 0.65) / 0.35) : 1;
      boxOpacity = 1 - clamp01((q - 0.38) / 0.28);
      cardOpacity = 1 - clamp01((q - 0.28) / 0.24);
      opacity = p > 0.90 ? clamp01((1 - p) / 0.10) : 1;
      displayConfidence = targetConfidence;
    }
  }

  // Piecewise linear perspective mapping: back (u=0) -> gate (u=0.40) -> front (u=1.0)
  const x =
    u <= 0.4
      ? lerp(lane.backX, lane.gateX, u / 0.4)
      : lerp(lane.gateX, lane.frontX, (u - 0.4) / 0.6);
  const y =
    u <= 0.4
      ? lerp(lane.backY, lane.gateY, u / 0.4)
      : lerp(lane.gateY, lane.frontY, (u - 0.4) / 0.6);

  // Smooth exponential-feeling perspective scale calibrated to the stainless-steel turnstile height
  // (at gate y=70%, turnstile height is ~17% of frame; adult person should be ~1.6x taller than pedestal)
  const scale =
    u <= 0.4
      ? lerp(0.48, 0.98, u / 0.4)
      : lerp(0.98, 1.48, (u - 0.4) / 0.6);

  return {
    phase,
    x,
    y,
    scale,
    opacity,
    isWalking,
    facingCamera,
    gateOpen,
    boxOpacity,
    cardOpacity,
    displayConfidence,
  };
}
