import React from 'react';
import { DayStatus, Lang } from '../types';
import { useT } from '../i18n';

interface StatusTextProps {
  status: DayStatus | 'unknown';
  lang: Lang;
}

export const StatusText: React.FC<StatusTextProps> = ({ status, lang }) => {
  const t = useT(lang);

  const config: Record<
    DayStatus | 'unknown',
    { label: string; textClass: string; markerClass: string }
  > = {
    on_time: {
      label: t('status_on_time'),
      textClass: 'text-emerald-700 dark:text-emerald-400',
      markerClass: 'bg-emerald-600 dark:bg-emerald-400',
    },
    late: {
      label: t('status_late'),
      textClass: 'text-amber-700 dark:text-amber-400',
      markerClass: 'bg-amber-600 dark:bg-amber-400',
    },
    early_leave: {
      label: t('status_early_leave'),
      textClass: 'text-sky-700 dark:text-sky-400',
      markerClass: 'bg-sky-600 dark:bg-sky-400',
    },
    absent: {
      label: t('status_absent'),
      textClass: 'text-slate-600 dark:text-slate-400',
      markerClass: 'bg-slate-400 dark:bg-slate-500',
    },
    unknown: {
      label: t('status_unknown'),
      textClass: 'text-red-700 dark:text-red-400',
      markerClass: 'bg-red-600 dark:bg-red-400',
    },
  };

  const c = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium ${c.textClass}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${c.markerClass}`} aria-hidden="true" />
      {c.label}
    </span>
  );
};
