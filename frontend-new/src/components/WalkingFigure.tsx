import React, { useEffect, useState } from 'react';
import {
  SPRITES_IN_FEMALE,
  SPRITES_IN_MALE,
  SPRITES_OUT_FEMALE,
  SPRITES_OUT_MALE,
  SPRITES_VISITOR_MALE,
} from '../data/demoData';
import { ScenePhase } from '../lib/sceneMotion';

export type FigureStyle = 'male' | 'female' | 'visitor';

interface WalkingFigureProps {
  styleVariant: FigureStyle;
  isWalking: boolean;
  facingCamera: boolean;
  accentColor: string;
  phase: ScenePhase;
  showLandmarks: boolean;
  isAmbient?: boolean;
  /** Optional deterministic frame override (used for browser verification/debug) */
  stepClockMs?: number;
}

/**
 * Uniform 260x680 bottom-aligned photorealistic 4-frame walk-cycle sprites.
 * All frames share exact shoe baseline & head center so zero jitter occurs between steps.
 */
const SPRITE_SPECS: Record<
  string,
  {
    frames: string[];
    sequence: number[];
    aspect: string;
    headX: number;
    headY: number;
    headW: number;
    headH: number;
    idleFrame: number;
  }
> = {
  male_front: {
    frames: SPRITES_IN_MALE,
    sequence: [0, 1, 2, 3],
    aspect: '260 / 680',
    headX: 50,
    headY: 11.2,
    headW: 34,
    headH: 13.8,
    idleFrame: 1,
  },
  female_front: {
    frames: SPRITES_IN_FEMALE,
    sequence: [0, 1, 3, 1],
    aspect: '260 / 680',
    headX: 50,
    headY: 12.2,
    headW: 34,
    headH: 14.0,
    idleFrame: 1,
  },
  visitor_front: {
    frames: SPRITES_VISITOR_MALE,
    sequence: [0, 1, 3, 1],
    aspect: '260 / 680',
    headX: 50,
    headY: 11.8,
    headW: 34,
    headH: 13.8,
    idleFrame: 1,
  },
  male_back: {
    frames: SPRITES_OUT_MALE,
    sequence: [0, 1, 2, 3],
    aspect: '260 / 680',
    headX: 48,
    headY: 10.6,
    headW: 33,
    headH: 13.0,
    idleFrame: 1,
  },
  female_back: {
    frames: SPRITES_OUT_FEMALE,
    sequence: [0, 1, 2, 3],
    aspect: '260 / 680',
    headX: 50,
    headY: 11.6,
    headW: 35,
    headH: 13.8,
    idleFrame: 1,
  },
  visitor_back: {
    frames: SPRITES_OUT_MALE,
    sequence: [0, 1, 2, 3],
    aspect: '260 / 680',
    headX: 48,
    headY: 10.6,
    headW: 33,
    headH: 13.0,
    idleFrame: 1,
  },
};

export function getCutoutSpec(styleVariant: FigureStyle, facingCamera: boolean) {
  const key = `${styleVariant}_${facingCamera ? 'front' : 'back'}`;
  return SPRITE_SPECS[key] ?? SPRITE_SPECS.male_front;
}

const STEP_INTERVAL_MS = 185; // ~5.4 crisp real human footsteps per second (~2 full strides/sec)

export const WalkingFigure: React.FC<WalkingFigureProps> = ({
  styleVariant,
  isWalking,
  facingCamera,
  accentColor,
  phase,
  showLandmarks,
  isAmbient = false,
  stepClockMs,
}) => {
  const spec = getCutoutSpec(styleVariant, facingCamera);
  const [seqPos, setSeqPos] = useState(0);

  useEffect(() => {
    if (!isWalking || stepClockMs !== undefined) return;
    const id = window.setInterval(() => {
      setSeqPos((prev) => (prev + 1) % spec.sequence.length);
    }, STEP_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isWalking, spec.sequence.length, stepClockMs]);

  const activeFrameIdx = !isWalking
    ? spec.idleFrame
    : stepClockMs !== undefined
      ? spec.sequence[Math.floor(stepClockMs / STEP_INTERVAL_MS) % spec.sequence.length]
      : spec.sequence[seqPos % spec.sequence.length];

  // Subtle vertical weight transfer synced to actual mid-stance vs contact frame
  const stepBobPx = isWalking && activeFrameIdx === 1 ? -2.2 : 0;
  const isRetreatingVisitor = styleVariant === 'visitor' && !facingCamera;

  return (
    <div className="relative h-full w-full select-none">
      {/* Grounded contact shadow resting directly on the marble corridor tiles */}
      <div
        className="pointer-events-none absolute -bottom-[1.2%] left-1/2 -translate-x-1/2"
        style={{ width: '88%', height: '6.2%' }}
      >
        <div
          className="h-full w-full rounded-[100%]"
          style={{
            background: isAmbient
              ? 'radial-gradient(ellipse at center, rgba(9,17,34,0.38) 0%, transparent 72%)'
              : 'radial-gradient(ellipse at center, rgba(9,17,34,0.62) 0%, rgba(9,17,34,0.22) 48%, transparent 74%)',
          }}
        />
        {!isAmbient && (
          <svg
            viewBox="0 0 100 32"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <ellipse
              cx="50"
              cy="17"
              rx="48"
              ry="12"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.6"
              strokeOpacity={phase === 'scanning' || phase === 'matched' || phase === 'denied' ? 0.9 : 0.45}
            />
            {(phase === 'scanning' || phase === 'matched' || phase === 'denied') && (
              <ellipse
                cx="50"
                cy="17"
                rx="48"
                ry="12"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.4"
                className="animate-floor-ring"
                style={{ transformOrigin: '50px 17px' }}
              />
            )}
          </svg>
        )}
      </div>

      {/* Stacked preloaded photorealistic walk-cycle frames (0ms instant swap, zero flicker!) */}
      <div
        className="relative h-full w-full transition-transform duration-150 ease-out"
        style={{ transform: `translateY(${stepBobPx}px)` }}
      >
        {spec.frames.map((src, idx) => {
          const isCurrent = idx === activeFrameIdx;
          return (
            <img
              key={src}
              src={src}
              alt=""
              draggable={false}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
              style={{
                opacity: isCurrent ? 1 : 0,
                filter: isAmbient
                  ? 'brightness(0.84) contrast(0.96) saturate(0.82)'
                  : isRetreatingVisitor
                    ? 'brightness(0.88) contrast(1.04) saturate(0.8)'
                    : `brightness(0.96) contrast(1.04) drop-shadow(0 0 10px ${accentColor}26)`,
              }}
            />
          );
        })}

        {/* 5-point biometric facial landmark dots locked tightly onto the real person's face */}
        {showLandmarks && facingCamera && !isAmbient && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${spec.headX}%`,
              top: `${spec.headY + 0.8}%`,
              width: `${spec.headW}%`,
              height: `${spec.headH}%`,
            }}
            aria-hidden="true"
          >
            <path
              d="M34 38 L66 38 L50 56 L38 72 L62 72 Z"
              fill={accentColor}
              fillOpacity="0.14"
              stroke={accentColor}
              strokeWidth="2.1"
              strokeDasharray="5 3"
              strokeOpacity="0.92"
            />
            {[
              [34, 38],
              [66, 38],
              [50, 56],
              [38, 72],
              [62, 72],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="4.2"
                fill="#FFFFFF"
                stroke={accentColor}
                strokeWidth="2"
              />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
};
