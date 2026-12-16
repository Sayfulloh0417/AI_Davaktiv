import React, { useState } from 'react';
import { UserRoundX } from 'lucide-react';

interface BiometricAvatarProps {
  name?: string | null;
  photoUrl?: string | null;
  seed: number;
  isKnown?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLandmarks?: boolean;
}

const PALETTES = [
  ['#061522', '#00C995', '#D1FAE5'],
  ['#081B2A', '#00BFA6', '#CCFBF1'],
  ['#0B2231', '#10B981', '#E2E8F0'],
  ['#0F2D42', '#3B82F6', '#DBEAFE'],
  ['#064E3B', '#00C995', '#D1FAE5'],
  ['#101D2D', '#00BFA6', '#E2E8F0'],
];

export const BiometricAvatar: React.FC<BiometricAvatarProps> = ({
  name,
  photoUrl,
  seed,
  isKnown = true,
  size = 'md',
  showLandmarks = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'md'
        ? 'h-10 w-10 text-xs'
        : size === 'lg'
          ? 'h-14 w-14 text-sm'
          : 'h-32 w-32 text-2xl';

  if (photoUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-[#16334A] bg-[#F3F7FC] dark:bg-[#061522] ${sizeClass}`}
      >
        <img
          src={photoUrl}
          alt={name || 'Face snapshot'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        {showLandmarks && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <rect
              x="14"
              y="10"
              width="72"
              height="80"
              fill="none"
              stroke={isKnown ? '#00F0B5' : '#F43F5E'}
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <circle cx="38" cy="42" r="2.3" fill="#00F0B5" />
            <circle cx="62" cy="42" r="2.3" fill="#00F0B5" />
            <circle cx="50" cy="54" r="2.3" fill="#00F0B5" />
            <circle cx="41" cy="68" r="2.3" fill="#00F0B5" />
            <circle cx="59" cy="68" r="2.3" fill="#00F0B5" />
          </svg>
        )}
      </div>
    );
  }

  if (!isKnown) {
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-rose-200 bg-rose-50 text-[#F43F5E] dark:border-rose-900/60 dark:bg-rose-950/50 ${sizeClass}`}
      >
        <UserRoundX className={size === 'xl' ? 'h-10 w-10' : 'h-4 w-4'} />
        {showLandmarks && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <rect
              x="12"
              y="10"
              width="76"
              height="80"
              fill="none"
              stroke="#F43F5E"
              strokeWidth="2"
            />
            <circle cx="38" cy="42" r="2.2" fill="#00F0B5" />
            <circle cx="62" cy="42" r="2.2" fill="#00F0B5" />
            <circle cx="50" cy="54" r="2.2" fill="#00F0B5" />
          </svg>
        )}
      </div>
    );
  }

  const palette = PALETTES[Math.abs(seed) % PALETTES.length];
  const initials = (name || 'DA')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/70 dark:border-[#16334A] font-display font-semibold select-none ${sizeClass}`}
      style={{
        background: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})`,
        color: '#FFFFFF',
      }}
    >
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
      >
        <circle cx="50" cy="44" r="26" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
        <path
          d="M22 92 C24 72, 76 72, 78 92"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        {showLandmarks && (
          <>
            <circle cx="39" cy="40" r="2.4" fill="#00F0B5" />
            <circle cx="61" cy="40" r="2.4" fill="#00F0B5" />
            <circle cx="50" cy="49" r="2.4" fill="#00F0B5" />
            <circle cx="42" cy="58" r="2.4" fill="#00F0B5" />
            <circle cx="58" cy="58" r="2.4" fill="#00F0B5" />
          </>
        )}
      </svg>
      <span className="relative z-10 tracking-tight">{initials}</span>
    </div>
  );
};
