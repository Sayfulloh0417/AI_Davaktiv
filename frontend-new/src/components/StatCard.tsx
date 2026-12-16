import React from 'react';
import { motion } from 'motion/react';

export type StatAccent = 'emerald' | 'success' | 'warning' | 'neutral' | 'danger';

interface StatCardProps {
  label: string;
  value: number;
  sub: string;
  trendPct: string;
  sparkPoints: number[];
  accent: StatAccent;
  active?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
}

const ACCENT_MAP: Record<
  StatAccent,
  {
    stroke: string;
    fill: string;
    iconBg: string;
    iconText: string;
    valText: string;
    glow: string;
    ring: string;
  }
> = {
  emerald: {
    stroke: '#00C995',
    fill: 'rgba(0, 201, 149, 0.16)',
    iconBg: 'bg-[#00C995]/12 border-[#00C995]/25',
    iconText: 'text-[#00BFA6] dark:text-[#00F0B5]',
    valText: 'text-[#101D2D] dark:text-white',
    glow: 'hover:shadow-[0_12px_32px_-8px_rgba(0,201,149,0.22)]',
    ring: 'border-[#00C995] ring-2 ring-[#00C995]/20',
  },
  success: {
    stroke: '#10B981',
    fill: 'rgba(16, 185, 129, 0.16)',
    iconBg: 'bg-emerald-500/12 border-emerald-500/25',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    valText: 'text-emerald-600 dark:text-emerald-400',
    glow: 'hover:shadow-[0_12px_32px_-8px_rgba(16,185,129,0.22)]',
    ring: 'border-[#10B981] ring-2 ring-[#10B981]/20',
  },
  warning: {
    stroke: '#F59E0B',
    fill: 'rgba(245, 158, 11, 0.16)',
    iconBg: 'bg-amber-500/12 border-amber-500/25',
    iconText: 'text-[#F59E0B]',
    valText: 'text-amber-600 dark:text-amber-400',
    glow: 'hover:shadow-[0_12px_32px_-8px_rgba(245,158,11,0.22)]',
    ring: 'border-[#F59E0B] ring-2 ring-[#F59E0B]/20',
  },
  neutral: {
    stroke: '#3B82F6',
    fill: 'rgba(59, 130, 246, 0.14)',
    iconBg: 'bg-blue-500/10 border-blue-500/20',
    iconText: 'text-[#3B82F6]',
    valText: 'text-[#101D2D] dark:text-slate-200',
    glow: 'hover:shadow-[0_12px_32px_-8px_rgba(59,130,246,0.18)]',
    ring: 'border-[#3B82F6] ring-2 ring-[#3B82F6]/20',
  },
  danger: {
    stroke: '#F43F5E',
    fill: 'rgba(244, 63, 94, 0.16)',
    iconBg: 'bg-rose-500/12 border-rose-500/25',
    iconText: 'text-[#F43F5E]',
    valText: 'text-[#F43F5E]',
    glow: 'hover:shadow-[0_12px_32px_-8px_rgba(244,63,94,0.22)]',
    ring: 'border-[#F43F5E] ring-2 ring-[#F43F5E]/20',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sub,
  trendPct,
  sparkPoints,
  accent,
  active = false,
  icon: Icon,
  onClick,
}) => {
  const theme = ACCENT_MAP[accent];

  const maxV = Math.max(1, ...sparkPoints);
  const minV = Math.min(...sparkPoints);
  const range = Math.max(1, maxV - minV);
  const w = 100;
  const h = 32;

  const coords = sparkPoints.map((v, i) => {
    const x = (i / Math.max(1, sparkPoints.length - 1)) * w;
    const y = h - 4 - ((v - minV) / range) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className={`group relative flex flex-col justify-between rounded-2xl border bg-white/78 backdrop-blur-xl p-4 text-left shadow-[0_4px_20px_rgba(16,29,45,0.05)] transition-all dark:bg-[#0B1D2E]/78 dark:shadow-[0_8px_28px_rgba(0,0,0,0.3)] ${
        active
          ? theme.ring
          : `border-slate-200/80 dark:border-[#16334A] ${theme.glow}`
      }`}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${theme.iconBg}`}
        >
          <Icon className={`h-4.5 w-4.5 ${theme.iconText}`} />
        </div>
        <span className="font-mono text-[11px] font-semibold text-[#718096] dark:text-slate-300 tabular-nums">
          {trendPct}
        </span>
      </div>

      <div className="mt-3">
        <p className="text-xs font-medium text-[#718096] dark:text-slate-400">
          {label}
        </p>
        <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${theme.valText}`}>
          {value}
        </p>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="truncate text-[11px] text-[#718096] dark:text-slate-400">
          {sub}
        </span>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-20 shrink-0 overflow-visible">
          <path d={areaPath} fill={theme.fill} />
          <motion.path
            d={linePath}
            fill="none"
            stroke={theme.stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </svg>
      </div>
    </motion.button>
  );
};
