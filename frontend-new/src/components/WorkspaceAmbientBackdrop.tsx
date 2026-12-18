import React from 'react';
import { ASSET_CAM_OUT } from '../data/demoData';

export const WorkspaceAmbientBackdrop: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Rich multi-tone base gradient (no flat white or flat black) */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#EEF2FF] via-[#F0F9FF] to-[#ECFEFF] dark:from-[#090F20] dark:via-[#0D1630] dark:to-[#0A1D28]" />

      {/* Ultra-soft architectural lobby depth texture */}
      <img
        src={ASSET_CAM_OUT}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full scale-105 object-cover opacity-[0.07] mix-blend-multiply blur-[2px] dark:opacity-[0.10] dark:mix-blend-screen"
      />

      {/* Animated ambient color orbs */}
      <div
        className="animate-orb-a absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl dark:opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(99,102,241,0.42) 0%, rgba(59,130,246,0.16) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-orb-b absolute -right-28 top-1/4 h-[520px] w-[520px] rounded-full opacity-50 blur-3xl dark:opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(20,184,166,0.34) 0%, rgba(14,165,233,0.14) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-orb-c absolute -bottom-32 left-1/3 h-[480px] w-[480px] rounded-full opacity-45 blur-3xl dark:opacity-28"
        style={{
          background:
            'radial-gradient(circle, rgba(168,85,247,0.28) 0%, rgba(99,102,241,0.12) 55%, transparent 75%)',
        }}
      />

      {/* Animated neural / biometric vector mesh (512-D embedding visual motif) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-[0.38] dark:opacity-[0.26]"
      >
        <defs>
          <linearGradient id="meshLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {/* Optical radar arcs */}
        <circle
          cx="1210"
          cy="170"
          r="190"
          fill="none"
          stroke="url(#meshLineGrad)"
          strokeWidth="1"
          strokeDasharray="6 10"
          className="animate-dash-flow"
        />
        <circle
          cx="1210"
          cy="170"
          r="290"
          fill="none"
          stroke="url(#meshLineGrad)"
          strokeWidth="0.9"
          strokeDasharray="4 14"
        />
        <circle
          cx="260"
          cy="760"
          r="220"
          fill="none"
          stroke="url(#meshLineGrad)"
          strokeWidth="1"
          strokeDasharray="8 12"
          className="animate-dash-flow"
        />

        {/* Animated vector links */}
        <g stroke="url(#meshLineGrad)" strokeWidth="1" strokeDasharray="5 9" className="animate-dash-flow">
          <line x1="160" y1="180" x2="360" y2="290" />
          <line x1="360" y1="290" x2="590" y2="210" />
          <line x1="590" y1="210" x2="880" y2="330" />
          <line x1="880" y1="330" x2="1210" y2="170" />
          <line x1="260" y1="760" x2="520" y2="620" />
          <line x1="520" y1="620" x2="830" y2="710" />
          <line x1="830" y1="710" x2="1120" y2="540" />
          <line x1="1120" y1="540" x2="1210" y2="170" />
          <line x1="590" y1="210" x2="520" y2="620" />
        </g>

        {/* Key biometric constellation nodes */}
        {[
          [160, 180, '#4F46E5'],
          [360, 290, '#0EA5E9'],
          [590, 210, '#6366F1'],
          [880, 330, '#14B8A6'],
          [1210, 170, '#4F46E5'],
          [260, 760, '#0EA5E9'],
          [520, 620, '#8B5CF6'],
          [830, 710, '#14B8A6'],
          [1120, 540, '#3B82F6'],
        ].map(([cx, cy, fill], i) => (
          <g key={i}>
            <circle cx={cx as number} cy={cy as number} r="10" fill={fill as string} opacity="0.14" />
            <circle cx={cx as number} cy={cy as number} r="3.2" fill={fill as string} opacity="0.7" />
          </g>
        ))}

        {/* Subtle geometric scanning corner brackets */}
        <g stroke="#4F46E5" strokeWidth="1.5" opacity="0.28" fill="none">
          <path d="M1196 156 h12 v12 M1196 184 h12 v-12" />
          <path d="M1224 156 h-12 v12 M1224 184 h-12 v-12" />
        </g>
      </svg>
    </div>
  );
};
