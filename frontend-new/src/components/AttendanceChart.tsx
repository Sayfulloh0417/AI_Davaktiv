import React, { useState } from 'react';
import { SeriesPoint } from '../lib/analytics';
import { Lang } from '../types';
import { useT } from '../i18n';

interface AttendanceChartProps {
  points: SeriesPoint[];
  lang: Lang;
  height?: number;
}

export const AttendanceChart: React.FC<AttendanceChartProps> = ({
  points,
  lang,
  height = 230,
}) => {
  const t = useT(lang);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    4,
    ...points.map((p) => p.onTime + p.late + p.unknown)
  );
  // Nice top tick rounded to multiple of 2
  const yMax = Math.ceil(maxVal / 2) * 2;
  const ticks = [0, Math.round(yMax / 2), yMax];

  const svgWidth = 680;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const slotW = points.length > 0 ? chartW / points.length : chartW;
  const barW = Math.min(28, Math.max(10, slotW * 0.56));

  const hovered = hoveredIdx != null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-5 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-gradient-to-t from-indigo-600 to-sky-500" aria-hidden="true" />
          {t('status_on_time')}
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-gradient-to-t from-amber-500 to-yellow-400" aria-hidden="true" />
          {t('status_late')}
        </span>
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-gradient-to-t from-rose-600 to-pink-400" aria-hidden="true" />
          {t('filter_unknown')}
        </span>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={t('chart_title')}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="barOnTime" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <linearGradient id="barLate" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <linearGradient id="barUnknown" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => {
            const y = padTop + chartH - (tick / yMax) * chartH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={svgWidth - padRight}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-indigo-200/70 dark:text-indigo-500/20"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[11px] dark:fill-slate-400"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {points.map((p, idx) => {
            const xCenter = padLeft + slotW * idx + slotW / 2;
            const x = xCenter - barW / 2;
            const hOn = (p.onTime / yMax) * chartH;
            const hLate = (p.late / yMax) * chartH;
            const hUnk = (p.unknown / yMax) * chartH;
            const yOn = padTop + chartH - hOn;
            const yLate = yOn - hLate;
            const yUnk = yLate - hUnk;
            const isHovered = hoveredIdx === idx;
            const showLabel =
              points.length <= 8 || idx % 2 === 0 || idx === points.length - 1;

            return (
              <g
                key={`${p.label}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                <rect
                  x={padLeft + slotW * idx}
                  y={padTop}
                  width={slotW}
                  height={chartH + padBottom}
                  fill={isHovered ? 'currentColor' : 'transparent'}
                  className="text-indigo-100/55 transition-colors dark:text-indigo-500/12"
                />
                {p.onTime > 0 && (
                  <rect
                    x={x}
                    y={yOn}
                    width={barW}
                    height={hOn}
                    rx={3}
                    fill="url(#barOnTime)"
                    opacity={hoveredIdx == null || isHovered ? 1 : 0.45}
                  />
                )}
                {p.late > 0 && (
                  <rect
                    x={x}
                    y={yLate}
                    width={barW}
                    height={Math.max(hLate - 1.5, 1)}
                    rx={3}
                    fill="url(#barLate)"
                    opacity={hoveredIdx == null || isHovered ? 1 : 0.45}
                  />
                )}
                {p.unknown > 0 && (
                  <rect
                    x={x}
                    y={yUnk}
                    width={barW}
                    height={Math.max(hUnk - 1.5, 1)}
                    rx={3}
                    fill="url(#barUnknown)"
                    opacity={hoveredIdx == null || isHovered ? 1 : 0.45}
                  />
                )}
                {showLabel && (
                  <text
                    x={xCenter}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10.5px] dark:fill-slate-400"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hovered && hoveredIdx != null && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-lg border border-indigo-200/80 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md dark:border-indigo-500/30 dark:bg-[#131D35]/95"
            style={{
              left: `${Math.min(78, Math.max(8, ((hoveredIdx + 0.5) / points.length) * 86 + 6))}%`,
            }}
          >
            <div className="mb-1 font-mono font-semibold text-slate-900 dark:text-white">
              {hovered.label}
            </div>
            <div className="space-y-0.5 tabular-nums text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-4">
                <span>{t('status_on_time')}</span>
                <span className="font-mono font-semibold text-indigo-600 dark:text-sky-300">
                  {hovered.onTime}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>{t('status_late')}</span>
                <span className="font-mono font-semibold text-amber-600 dark:text-amber-300">
                  {hovered.late}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>{t('filter_unknown')}</span>
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-300">
                  {hovered.unknown}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
