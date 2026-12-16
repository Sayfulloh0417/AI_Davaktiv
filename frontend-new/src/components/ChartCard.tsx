import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Lang } from '../types';
import { useT } from '../i18n';

export type TimeRangeFilter = 'today' | '7d' | '30d' | 'custom';

export interface AnalyticsPoint {
  label: string;
  onTime: number;
  late: number;
  absent: number;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  lang: Lang;
  dataByRange: Record<TimeRangeFilter, AnalyticsPoint[]>;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  lang,
  dataByRange,
}) => {
  const t = useT(lang);
  const [range, setRange] = useState<TimeRangeFilter>('7d');
  const [customFrom, setCustomFrom] = useState(() =>
    new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
  );
  const [customTo, setCustomTo] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = dataByRange[range] ?? dataByRange['7d'];

  const { w, h, padX, padY, maxVal, pathOnTime, areaOnTime, pathLate, pathAbsent, coords } =
    useMemo(() => {
      const width = 680;
      const height = 220;
      const px = 28;
      const py = 20;
      const maxV = Math.max(
        5,
        ...points.map((p) => Math.max(p.onTime, p.late, p.absent))
      );

      const getXY = (idx: number, val: number) => {
        const x =
          px + (idx / Math.max(1, points.length - 1)) * (width - px * 2);
        const y = height - py - (val / maxV) * (height - py * 2);
        return { x, y };
      };

      const buildSmooth = (vals: number[]) => {
        const pts = vals.map((v, i) => getXY(i, v));
        if (pts.length === 0) return { line: '', area: '', pts };
        let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          const cx = ((prev.x + curr.x) / 2).toFixed(1);
          d += ` C ${cx},${prev.y.toFixed(1)} ${cx},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
        }
        const last = pts[pts.length - 1];
        const first = pts[0];
        const area = `${d} L ${last.x.toFixed(1)},${height - py} L ${first.x.toFixed(1)},${height - py} Z`;
        return { line: d, area, pts };
      };

      const onTimeSeries = buildSmooth(points.map((p) => p.onTime));
      const lateSeries = buildSmooth(points.map((p) => p.late));
      const absentSeries = buildSmooth(points.map((p) => p.absent));

      return {
        w: width,
        h: height,
        padX: px,
        padY: py,
        maxVal: maxV,
        pathOnTime: onTimeSeries.line,
        areaOnTime: onTimeSeries.area,
        pathLate: lateSeries.line,
        pathAbsent: absentSeries.line,
        coords: points.map((p, i) => ({
          ...p,
          x: onTimeSeries.pts[i]?.x ?? 0,
          yOnTime: onTimeSeries.pts[i]?.y ?? 0,
          yLate: lateSeries.pts[i]?.y ?? 0,
          yAbsent: absentSeries.pts[i]?.y ?? 0,
        })),
      };
    }, [points]);

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#718096] dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-[#F3F7FC] p-0.5 dark:border-[#16334A] dark:bg-[#061522]">
            {(
              [
                ['today', t('filter_today')],
                ['7d', t('filter_7d')],
                ['30d', t('filter_30d')],
                ['custom', t('filter_custom')],
              ] as [TimeRangeFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  range === key
                    ? 'bg-[#081B2A] text-white shadow-xs dark:bg-[#00C995] dark:text-[#061522]'
                    : 'text-[#718096] hover:text-[#101D2D] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {range === 'custom' && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-2.5 text-xs dark:border-[#16334A] dark:bg-[#061522]">
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-[#101D2D] dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white"
          />
          <span className="text-[#718096]">–</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-[#101D2D] dark:border-[#16334A] dark:bg-[#0B1D2E] dark:text-white"
          />
        </div>
      )}

      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center gap-5 text-xs text-[#718096] dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#00C995]" />
          {t('status_on_time')}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
          {t('status_late')}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
          {t('status_absent')}
        </span>
      </div>

      {/* Interactive SVG Area & Line Chart */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-56 w-full overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00C995" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#00C995" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
            const y = h - padY - step * (h - padY * 2);
            const labelVal = Math.round(step * maxVal);
            return (
              <g key={step}>
                <line
                  x1={padX}
                  y1={y}
                  x2={w - padX}
                  y2={y}
                  className="stroke-slate-200/80 dark:stroke-[#16334A]"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#718096] text-[10px] font-mono"
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          <path d={areaOnTime} fill="url(#emeraldArea)" />

          <motion.path
            key={`on-${range}`}
            d={pathOnTime}
            fill="none"
            stroke="#00C995"
            strokeWidth="2.8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
          <motion.path
            key={`late-${range}`}
            d={pathLate}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
          <motion.path
            key={`abs-${range}`}
            d={pathAbsent}
            fill="none"
            stroke="#F43F5E"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />

          {/* Hover vertical guide & points */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={padY}
                x2={activePoint.x}
                y2={h - padY}
                stroke="#00C995"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle cx={activePoint.x} cy={activePoint.yOnTime} r="5" fill="#00F0B5" stroke="#061522" strokeWidth="2" />
              <circle cx={activePoint.x} cy={activePoint.yLate} r="4.5" fill="#F59E0B" stroke="#061522" strokeWidth="1.5" />
              <circle cx={activePoint.x} cy={activePoint.yAbsent} r="4" fill="#F43F5E" stroke="#061522" strokeWidth="1.5" />
            </g>
          )}

          {/* X-axis labels and hover hit targets */}
          {coords.map((pt, i) => (
            <g key={`${pt.label}-${i}`}>
              <text
                x={pt.x}
                y={h - 2}
                textAnchor="middle"
                className="fill-[#718096] text-[10px] font-mono"
              >
                {pt.label}
              </text>
              <rect
                x={pt.x - (w - padX * 2) / Math.max(2, coords.length * 2)}
                y={0}
                width={(w - padX * 2) / Math.max(1, coords.length)}
                height={h}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                className="cursor-crosshair"
              />
            </g>
          ))}
        </svg>

        {activePoint && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-xl border border-[#00C995]/30 bg-[#061522]/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-md"
            style={{
              left: `clamp(8px, ${(activePoint.x / w) * 100 - 10}%, calc(100% - 170px))`,
            }}
          >
            <p className="mb-1 font-mono text-[11px] font-semibold text-[#00F0B5]">
              {activePoint.label}
            </p>
            <div className="space-y-0.5 font-mono text-[11px] tabular-nums">
              <p className="flex justify-between gap-4">
                <span className="text-slate-300">{t('status_on_time')}:</span>
                <span className="font-semibold text-[#00F0B5]">{activePoint.onTime}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span className="text-slate-300">{t('status_late')}:</span>
                <span className="font-semibold text-amber-400">{activePoint.late}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span className="text-slate-300">{t('status_absent')}:</span>
                <span className="font-semibold text-rose-400">{activePoint.absent}</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
