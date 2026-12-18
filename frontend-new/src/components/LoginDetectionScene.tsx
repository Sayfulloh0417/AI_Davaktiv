import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
} from 'lucide-react';
import {
  ASSET_AVATAR_3,
  ASSET_AVATAR_4,
  ASSET_CAM_OUT,
  ASSET_CUTOUT_IN_FEMALE,
  ASSET_CUTOUT_IN_MALE,
  SPRITES_IN_FEMALE,
  SPRITES_IN_MALE,
  SPRITES_OUT_FEMALE,
  SPRITES_OUT_MALE,
  SPRITES_VISITOR_MALE,
} from '../data/demoData';
import { Avatar } from './Avatar';
import { FigureStyle, WalkingFigure, getCutoutSpec } from './WalkingFigure';
import {
  CORRIDOR_LANES,
  LaneId,
  SceneDirection,
  computeMotionFrame,
} from '../lib/sceneMotion';

interface Scenario {
  id: string;
  name: string;
  role: string;
  department: string;
  avatar: string | null;
  direction: SceneDirection;
  time: string;
  status: 'on_time' | 'unknown';
  confidence: number;
  laneId: LaneId;
  figureStyle: FigureStyle;
  ambientLane: LaneId;
}

const SCENARIOS: Scenario[] = [
  {
    id: 's-in-1',
    name: 'Sardorbek Xolmatov',
    role: 'Axborot tizimlari rahbari',
    department: 'Raqamli rivojlanish',
    avatar: ASSET_CUTOUT_IN_MALE,
    direction: 'IN',
    time: '08:41',
    status: 'on_time',
    confidence: 97.4,
    laneId: 2,
    figureStyle: 'male',
    ambientLane: 1,
  },
  {
    id: 's-out-1',
    name: 'Dilnoza Saidova',
    role: 'Kadrlar bo‘limi mutaxassisi',
    department: 'Kadrlar boshqaruvi',
    avatar: ASSET_AVATAR_4,
    direction: 'OUT',
    time: '18:09',
    status: 'on_time',
    confidence: 98.2,
    laneId: 3,
    figureStyle: 'female',
    ambientLane: 1,
  },
  {
    id: 's-unk-1',
    name: 'Noma’lum shaxs',
    role: 'Bazadan topilmadi',
    department: 'Kirish rad etildi',
    avatar: null,
    direction: 'IN',
    time: '10:12',
    status: 'unknown',
    confidence: 24.3,
    laneId: 2,
    figureStyle: 'visitor',
    ambientLane: 3,
  },
  {
    id: 's-in-2',
    name: 'Malika Rahimova',
    role: 'Bosh moliyaviy tahlilchi',
    department: 'Moliya va rejalashtirish',
    avatar: ASSET_CUTOUT_IN_FEMALE,
    direction: 'IN',
    time: '08:53',
    status: 'on_time',
    confidence: 96.1,
    laneId: 1,
    figureStyle: 'female',
    ambientLane: 3,
  },
  {
    id: 's-out-2',
    name: 'Javohir Abdullayev',
    role: 'Dasturiy ta’minot muhandisi',
    department: 'Raqamli rivojlanish',
    avatar: ASSET_AVATAR_3,
    direction: 'OUT',
    time: '18:17',
    status: 'on_time',
    confidence: 95.8,
    laneId: 3,
    figureStyle: 'male',
    ambientLane: 2,
  },
];

const CYCLE_DURATION_MS = 6400;
const STAGE_RATIO = 16 / 9;

export const LoginDetectionScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1440, height: 810 });
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [progress, setProgress] = useState(0.42);
  const [history, setHistory] = useState<Scenario[]>([SCENARIOS[0], SCENARIOS[3], SCENARIOS[1]]);
  const committedRef = useRef<string | null>(null);

  // Preload all 20 walk-cycle frames so leg steps switch with zero flash
  useEffect(() => {
    const all = [
      ...SPRITES_IN_MALE,
      ...SPRITES_IN_FEMALE,
      ...SPRITES_OUT_MALE,
      ...SPRITES_OUT_FEMALE,
      ...SPRITES_VISITOR_MALE,
    ];
    all.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  // Measure left panel and cover-fit an exact 16:9 stage so turnstile overlays never drift
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const cw = el.clientWidth || 840;
      const ch = el.clientHeight || 900;
      const boxRatio = cw / ch;
      if (boxRatio > STAGE_RATIO) {
        setStageSize({ width: cw, height: cw / STAGE_RATIO });
      } else {
        setStageSize({ width: ch * STAGE_RATIO, height: ch });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smooth 60fps animation loop synced to delta time
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let localP = 0.0;

    const tick = (now: number) => {
      const dt = Math.min(80, now - last);
      last = now;
      localP += dt / CYCLE_DURATION_MS;

      if (localP >= 1) {
        localP = 0;
        committedRef.current = null;
        setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length);
      } else {
        setProgress(localP);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    // Start first frame near scanning on initial mount only
    if (committedRef.current === null && scenarioIdx === 0) {
      localP = 0.0;
      setProgress(0.0);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [scenarioIdx]);

  const scenario = SCENARIOS[scenarioIdx];
  const lane = CORRIDOR_LANES[scenario.laneId];
  const isUnknown = scenario.status === 'unknown';

  const frame = useMemo(
    () => computeMotionFrame(progress, lane, scenario.direction, isUnknown, scenario.confidence),
    [progress, lane, scenario.direction, isUnknown, scenario.confidence]
  );

  // Subtle background colleague walking in the far distance on another lane
  const ambientLane = CORRIDOR_LANES[scenario.ambientLane];
  const ambientFrame = useMemo(() => {
    const ap = (progress + 0.35) % 1;
    return computeMotionFrame(ap, ambientLane, scenario.direction === 'IN' ? 'OUT' : 'IN', false, 95);
  }, [progress, ambientLane, scenario.direction]);

  // Append event to bottom history strip right when identity is verified or denied
  useEffect(() => {
    if (
      (frame.phase === 'matched' || frame.phase === 'denied') &&
      committedRef.current !== scenario.id
    ) {
      committedRef.current = scenario.id;
      setHistory((prev) => [scenario, ...prev.filter((item) => item.id !== scenario.id)].slice(0, 3));
    }
  }, [frame.phase, scenario]);

  const accentColor = isUnknown
    ? '#FB7185'
    : frame.phase === 'matched' || frame.phase === 'passing'
      ? scenario.direction === 'IN'
        ? '#34D399'
        : '#38BDF8'
      : '#22D3EE';

  const badgeText =
    frame.phase === 'approaching'
      ? 'ANIQLANMOQDA'
      : frame.phase === 'scanning'
        ? `${scenario.direction === 'IN' ? 'KIRISH' : 'CHIQISH'} · ${frame.displayConfidence.toFixed(1)}%`
        : frame.phase === 'denied' || frame.phase === 'retreating'
          ? `BEGONA · ${scenario.confidence.toFixed(1)}%`
          : `${scenario.direction === 'IN' ? 'KIRISH' : 'CHIQISH'} · ${scenario.confidence.toFixed(1)}%`;

  const activeSpec = getCutoutSpec(scenario.figureStyle, frame.facingCamera);
  const ambientStyle: FigureStyle = scenario.figureStyle === 'female' ? 'male' : 'female';
  const ambientSpec = getCutoutSpec(ambientStyle, ambientFrame.facingCamera);

  // Calibrated height so real adult figure stands realistically beside waist-height turnstile pedestals
  const figHeightPct = 30.5 * frame.scale;
  const headCenterX = frame.x;
  const headCenterY = frame.y - figHeightPct * (1 - activeSpec.headY / 100);
  const flipCardLeft = scenario.laneId === 3;

  // Turnstile glass geometry helpers
  const laneMidX = (lane.leftPostX + lane.rightPostX) / 2;
  const laneSpanX = lane.rightPostX - lane.leftPostX;

  const jumpToScenario = (idx: number) => {
    committedRef.current = null;
    setScenarioIdx(idx);
    setProgress(0.0);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#091122]"
    >
      {/* Calibrated 16:9 architectural corridor stage — guarantees exact alignment with real turnstiles */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
        style={{ width: `${stageSize.width}px`, height: `${stageSize.height}px` }}
      >
        <img
          src={ASSET_CAM_OUT}
          alt="DavAktiv turniket nazorat yo‘lagi"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />

        {/* Atmospheric grading that preserves the sunlit corridor clarity */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,17,34,0.72) 0%, rgba(15,23,42,0.18) 36%, rgba(15,23,42,0.22) 68%, rgba(9,17,34,0.88) 100%)',
          }}
        />

        {/* Subtle overhead AI camera optical cone illuminating the active lane */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cam-cone-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.48" />
              <stop offset="55%" stopColor={accentColor} stopOpacity="0.14" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <polygon
            points={`${laneMidX},21.5 ${lane.leftPostX - 1.5},71 ${lane.rightPostX + 1.5},71`}
            fill="url(#cam-cone-grad)"
            className="transition-all duration-500"
          />
          <line
            x1={laneMidX}
            y1="21.5"
            x2={headCenterX}
            y2={headCenterY}
            stroke={accentColor}
            strokeWidth="0.12"
            strokeDasharray="0.9 0.7"
            strokeOpacity={frame.boxOpacity * 0.65}
          />
        </svg>

        {/* Overhead smart-camera lens mount anchor along ceiling rail */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${laneMidX}%`, top: '21.5%' }}
        >
          <span
            className="flex h-3 w-6 items-center justify-center rounded-sm border border-white/25 bg-[#091122]/80 shadow-md"
          >
            <span
              className="block h-1.5 w-1.5 rounded-full shadow-[0_0_8px_currentColor]"
              style={{ backgroundColor: accentColor, color: accentColor }}
            />
          </span>
        </div>

        {/* Turnstile pedestal LED bars & animated glass flaps across all 3 lanes */}
        {([1, 2, 3] as LaneId[]).map((id) => {
          const g = CORRIDOR_LANES[id];
          const isActive = id === scenario.laneId;
          const ledColor = isActive ? accentColor : '#38BDF8';
          const ledOpacity = isActive ? 1 : 0.4;
          const flapGap = isActive ? frame.gateOpen : 0;

          return (
            <React.Fragment key={id}>
              {/* Left & right pedestal top LED status strips */}
              <div
                className="absolute h-[3px] -translate-x-1/2 rounded-full transition-colors duration-300"
                style={{
                  left: `${g.leftPostX}%`,
                  top: `${g.gateTopY}%`,
                  width: '1.1%',
                  backgroundColor: ledColor,
                  opacity: ledOpacity,
                  boxShadow: isActive ? `0 0 10px ${ledColor}` : 'none',
                }}
              />
              <div
                className="absolute h-[3px] -translate-x-1/2 rounded-full transition-colors duration-300"
                style={{
                  left: `${g.rightPostX}%`,
                  top: `${g.gateTopY}%`,
                  width: '1.1%',
                  backgroundColor: ledColor,
                  opacity: ledOpacity,
                  boxShadow: isActive ? `0 0 10px ${ledColor}` : 'none',
                }}
              />

              {/* Animated translucent glass turnstile barrier flaps */}
              {isActive && (
                <div
                  className="absolute overflow-hidden"
                  style={{
                    left: `${g.leftPostX + 0.5}%`,
                    width: `${g.rightPostX - g.leftPostX - 1.0}%`,
                    top: `${g.gateTopY + 1.2}%`,
                    height: '13.5%',
                  }}
                >
                  <div className="relative h-full w-full">
                    <div
                      className="absolute bottom-0 left-0 top-0 w-[49%] rounded-r-sm border transition-transform duration-150"
                      style={{
                        backgroundColor: `${accentColor}24`,
                        borderColor: `${accentColor}88`,
                        transform: `translateX(${-flapGap * 92}%)`,
                      }}
                    />
                    <div
                      className="absolute bottom-0 right-0 top-0 w-[49%] rounded-l-sm border transition-transform duration-150"
                      style={{
                        backgroundColor: `${accentColor}24`,
                        borderColor: `${accentColor}88`,
                        transform: `translateX(${flapGap * 92}%)`,
                      }}
                    />
                    {frame.phase === 'denied' && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-300/80 bg-rose-500/80 text-white shadow-lg shadow-rose-900/50">
                          <Lock className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Floor access direction chevron under the active lane */}
              {isActive && (
                <div
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{
                    left: `${(g.leftPostX + g.rightPostX) / 2}%`,
                    top: `${g.gateY + 3.2}%`,
                    width: `${laneSpanX * 0.72}%`,
                  }}
                >
                  <div
                    className="h-1 w-full rounded-full opacity-80"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                      boxShadow: `0 0 14px ${accentColor}`,
                    }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* Ambient far colleague so the hallway feels genuinely inhabited */}
        {ambientFrame.y < 69 && (
          <div
            className="absolute"
            style={{
              left: `${ambientFrame.x}%`,
              top: `${ambientFrame.y}%`,
              height: `${30.5 * ambientFrame.scale * 0.86}%`,
              aspectRatio: ambientSpec.aspect,
              transform: 'translate(-50%, -95%)',
              opacity: ambientFrame.opacity * 0.52,
              zIndex: 8,
            }}
          >
            <WalkingFigure
              styleVariant={ambientStyle}
              isWalking={ambientFrame.isWalking}
              facingCamera={ambientFrame.facingCamera}
              accentColor="#60A5FA"
              phase="approaching"
              showLandmarks={false}
              isAmbient
            />
          </div>
        )}

        {/* Active Photorealistic Person + LOCKED Face Bounding Box inside the exact same frame */}
        <div
          className="absolute"
          style={{
            left: `${frame.x}%`,
            top: `${frame.y}%`,
            height: `${figHeightPct}%`,
            aspectRatio: activeSpec.aspect,
            transform: 'translate(-50%, -95%)',
            opacity: frame.opacity,
            zIndex: 15,
          }}
        >
          <WalkingFigure
            styleVariant={scenario.figureStyle}
            isWalking={frame.isWalking}
            facingCamera={frame.facingCamera}
            accentColor={accentColor}
            phase={frame.phase}
            showLandmarks={frame.boxOpacity > 0.3}
          />

          {/* Tight Face-Detection Corner Reticle LOCKED directly around the real person's face */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200"
            style={{
              left: `${activeSpec.headX}%`,
              top: `${activeSpec.headY + 0.6}%`,
              width: `${activeSpec.headW + 10}%`,
              height: `${activeSpec.headH + 3.5}%`,
              opacity: frame.boxOpacity,
            }}
          >
            <div
              className="relative h-full w-full rounded-[4px]"
              style={{
                backgroundColor: `${accentColor}12`,
                boxShadow: `0 0 18px ${accentColor}50`,
              }}
            >
              <span className="absolute -left-px -top-px h-2.5 w-2.5 border-l-2 border-t-2" style={{ borderColor: accentColor }} />
              <span className="absolute -right-px -top-px h-2.5 w-2.5 border-r-2 border-t-2" style={{ borderColor: accentColor }} />
              <span className="absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2" style={{ borderColor: accentColor }} />
              <span className="absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2" style={{ borderColor: accentColor }} />

              {/* Moving laser scan line strictly inside the face box */}
              {frame.phase === 'scanning' && (
                <div
                  className="animate-face-scan absolute left-0 right-0 h-[2px]"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accentColor}, #FFFFFF, ${accentColor}, transparent)`,
                    boxShadow: `0 0 10px ${accentColor}`,
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Crisp unscaled status caption & hairline-linked Identity Card anchored to live head coords */}
        <div
          className="absolute z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-white shadow-lg backdrop-blur-md transition-opacity duration-200"
          style={{
            left: `${headCenterX}%`,
            top: `${Math.max(12, headCenterY - figHeightPct * 0.12)}%`,
            opacity: frame.boxOpacity,
            backgroundColor: isUnknown
              ? 'rgba(136, 19, 55, 0.85)'
              : frame.phase === 'matched' || frame.phase === 'passing'
                ? 'rgba(6, 78, 59, 0.85)'
                : 'rgba(15, 23, 42, 0.82)',
            borderColor: `${accentColor}AA`,
          }}
        >
          <span className="inline-flex items-center gap-1">
            {scenario.direction === 'IN' ? (
              <ArrowDownLeft className="h-3 w-3" />
            ) : (
              <ArrowUpRight className="h-3 w-3" />
            )}
            {badgeText}
          </span>
        </div>

        {/* Connector line + Floating verified/denied Identity Card */}
        {frame.cardOpacity > 0.02 && (
          <div
            className="absolute z-30 flex items-center transition-opacity duration-200"
            style={{
              top: `${Math.max(18, Math.min(62, headCenterY))}%`,
              left: flipCardLeft ? undefined : `${headCenterX + 3.2}%`,
              right: flipCardLeft ? `${100 - headCenterX + 3.2}%` : undefined,
              transform: 'translateY(-50%)',
              opacity: frame.cardOpacity,
            }}
          >
            {!flipCardLeft && (
              <div
                className="h-px w-8 shrink-0"
                style={{
                  background: `linear-gradient(90deg, ${accentColor}, ${accentColor}44)`,
                }}
              />
            )}

            <div
              className="w-60 rounded-xl border bg-[#0B1325]/92 p-3 text-white shadow-2xl backdrop-blur-xl"
              style={{ borderColor: `${accentColor}77` }}
            >
              <div className="flex items-center gap-2.5">
                {isUnknown ? (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-400/50 bg-rose-500/20 text-rose-300">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                ) : scenario.avatar?.includes('/sp_') ? (
                  <div
                    className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-800 ring-2"
                    style={{ '--tw-ring-color': accentColor } as React.CSSProperties}
                  >
                    <img
                      src={scenario.avatar}
                      alt={scenario.name}
                      className="h-full w-full object-cover object-top"
                      style={{ transform: 'scale(3.4)', transformOrigin: '50% 8%' }}
                    />
                  </div>
                ) : (
                  <div className="shrink-0 overflow-hidden rounded-full ring-2" style={{ '--tw-ring-color': accentColor } as React.CSSProperties}>
                    <Avatar src={scenario.avatar} name={scenario.name} size="md" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{scenario.name}</p>
                  <p className="truncate text-[10.5px] text-slate-300">{scenario.role}</p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/12 pt-2 font-mono text-[10.5px]">
                <span
                  className={`inline-flex items-center gap-1 whitespace-nowrap font-medium ${
                    isUnknown
                      ? 'text-rose-300'
                      : scenario.direction === 'IN'
                        ? 'text-emerald-300'
                        : 'text-sky-300'
                  }`}
                >
                  {isUnknown ? (
                    <>
                      <Lock className="h-3 w-3 shrink-0" />
                      Rad etildi
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      Tasdiqlandi
                    </>
                  )}
                </span>
                <span className="shrink-0 text-slate-200">{scenario.confidence.toFixed(1)}%</span>
              </div>
            </div>

            {flipCardLeft && (
              <div
                className="h-px w-8 shrink-0"
                style={{
                  background: `linear-gradient(270deg, ${accentColor}, ${accentColor}44)`,
                }}
              />
            )}
          </div>
        )}
      </div>

      {/* Top brand bar + quick interactive scenario switchers */}
      <div className="relative z-40 flex flex-wrap items-center justify-between gap-3 p-7">
        <div className="flex items-center gap-2.5 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-teal-400 shadow-lg shadow-indigo-500/30">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path
                d="M7.5 11V8.5C7.5 7.95 7.95 7.5 8.5 7.5H11M17 7.5H19.5C20.05 7.5 20.5 7.95 20.5 8.5V11M20.5 17V19.5C20.5 20.05 20.05 20.5 19.5 20.5H17M11 20.5H8.5C7.95 20.5 7.5 20.05 7.5 19.5V17"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <circle cx="14" cy="14" r="2.8" fill="#FFFFFF" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-tight">DavAktiv</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#091122]/65 p-1 backdrop-blur-md">
          {[
            { label: 'Kirish', idx: 0, dot: 'bg-emerald-400' },
            { label: 'Chiqish', idx: 1, dot: 'bg-sky-400' },
            { label: 'Begona', idx: 2, dot: 'bg-rose-400' },
          ].map((btn) => {
            const active =
              (btn.idx === 0 && !isUnknown && scenario.direction === 'IN') ||
              (btn.idx === 1 && !isUnknown && scenario.direction === 'OUT') ||
              (btn.idx === 2 && isUnknown);
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => jumpToScenario(btn.idx)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                  active
                    ? 'bg-white/18 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${btn.dot}`} aria-hidden="true" />
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom headline + live verified event strip */}
      <div className="relative z-40 p-7">
        <div className="max-w-lg text-white">
          <h2 className="font-display text-[28px] font-bold leading-tight tracking-tight drop-shadow [text-wrap:balance]">
            Yuz tanish asosida aqlli kirish va chiqish nazorati
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-200/90 drop-shadow">
            Xodimlar turniketdan o‘tayotganida yuzlari real vaqt rejimida skanerlanib, tasdiqlangach eshik ochiladi va davomat avtomatik qayd etiladi.
          </p>
        </div>

        <div className="mt-5 grid max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-3">
          {history.map((item, idx) => {
            const unk = item.status === 'unknown';
            return (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-[#091122]/78 px-3 py-2 text-white backdrop-blur-md"
              >
                {unk ? (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-rose-400/45 bg-rose-500/20 text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </div>
                ) : item.avatar?.includes('/sp_') ? (
                  <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-slate-800 ring-1 ring-white/25">
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="h-full w-full object-cover object-top"
                      style={{ transform: 'scale(3.4)', transformOrigin: '50% 8%' }}
                    />
                  </div>
                ) : (
                  <Avatar src={item.avatar} name={item.name} size="sm" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-medium">{item.name}</p>
                  <p
                    className={`font-mono text-[10px] ${
                      unk
                        ? 'text-rose-300'
                        : item.direction === 'IN'
                          ? 'text-emerald-300'
                          : 'text-sky-300'
                    }`}
                  >
                    {unk ? 'Rad etildi' : item.direction === 'IN' ? 'Kirish' : 'Chiqish'} · {item.time}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
