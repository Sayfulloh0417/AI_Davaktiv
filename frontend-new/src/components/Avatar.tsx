import React, { useState } from 'react';
import { User } from 'lucide-react';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  isUnknown?: boolean;
}

const TONES = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200',
  'bg-teal-100 text-teal-800 dark:bg-teal-500/25 dark:text-teal-200',
  'bg-sky-100 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200',
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({ src, name, size = 'md', isUnknown = false }) => {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-14 w-14 text-base'
        : 'h-9 w-9 text-xs';

  if (isUnknown) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 ${dims}`}
        aria-label={name}
      >
        <User className={size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} />
      </div>
    );
  }

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover object-top ${dims}`}
      />
    );
  }

  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = TONES[hash % TONES.length];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${tone} ${dims}`}
      aria-label={name}
    >
      {initialsOf(name)}
    </div>
  );
};
