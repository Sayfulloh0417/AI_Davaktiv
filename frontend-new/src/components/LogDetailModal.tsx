import React from 'react';
import { UserPlus, X } from 'lucide-react';
import { AttendanceLog, Lang } from '../types';
import { formatDateShort, formatTimeShort, useT } from '../i18n';
import { ASSET_CAM_IN, ASSET_CAM_OUT } from '../data/demoData';
import { Avatar } from './Avatar';
import { StatusText } from './StatusText';

interface LogDetailModalProps {
  log: AttendanceLog | null;
  matchThreshold: number;
  lang: Lang;
  onClose: () => void;
  onEnrollUnknown: (log: AttendanceLog) => void;
}

export const LogDetailModal: React.FC<LogDetailModalProps> = ({
  log,
  matchThreshold,
  lang,
  onClose,
  onEnrollUnknown,
}) => {
  const t = useT(lang);
  if (!log) return null;

  const frame = log.frame_path || (log.camera_id === 'cam_in' ? ASSET_CAM_IN : ASSET_CAM_OUT);
  const pct = Math.round(log.confidence * 100);
  const thresholdPct = Math.round(matchThreshold * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-lg border border-[#E3E6EA] bg-white shadow-xl dark:border-[#232A36] dark:bg-[#141922]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E3E6EA] px-5 py-4 dark:border-[#232A36]">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={log.snapshot_path}
              name={log.employee_name || '?'}
              size="md"
              isUnknown={!log.is_known}
            />
            <div className="min-w-0">
              <h2
                id="log-modal-title"
                className="truncate font-display text-base font-semibold text-[#111827] dark:text-slate-100"
              >
                {log.is_known && log.employee_name
                  ? log.employee_name
                  : t('status_unknown')}
              </h2>
              <p className="truncate text-xs text-[#5A6577] dark:text-slate-400">
                {log.employee_position || (log.is_known ? 'Xodim' : 'Bazadan topilmadi')}
                {log.employee_id_number ? ` · ${log.employee_id_number}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5A6577] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Captured frame */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
          <img
            src={frame}
            alt={log.employee_name || t('status_unknown')}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover ${
              log.camera_id === 'cam_in' ? 'object-[22%_center]' : 'object-center'
            }`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 font-mono text-xs text-white">
            {log.camera_id === 'cam_in' ? 'CAM-01 · Kirish' : 'CAM-02 · Chiqish'} ·{' '}
            {formatDateShort(log.timestamp, lang)} {formatTimeShort(log.timestamp)}
          </div>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E3E6EA] p-5 sm:grid-cols-4 dark:border-[#232A36]">
          <div>
            <p className="text-xs text-[#5A6577] dark:text-slate-400">{t('col_status')}</p>
            <div className="mt-1">
              <StatusText status={log.is_known ? log.status : 'unknown'} lang={lang} />
            </div>
          </div>
          <div>
            <p className="text-xs text-[#5A6577] dark:text-slate-400">Yo‘nalish</p>
            <p className="mt-1 text-[13px] font-medium text-[#111827] dark:text-slate-100">
              {log.direction === 'IN' ? t('dir_in') : t('dir_out')}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6577] dark:text-slate-400">{t('col_confidence')}</p>
            <p className="mt-1 font-mono text-[13px] font-semibold tabular-nums text-[#111827] dark:text-slate-100">
              {pct}%{' '}
              <span className="font-normal text-[#5A6577] dark:text-slate-400">
                (min {thresholdPct}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6577] dark:text-slate-400">BBox</p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#5A6577] dark:text-slate-400">
              [{log.bbox.join(', ')}]
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E3E6EA] px-5 py-3.5 dark:border-[#232A36]">
          {!log.is_known && (
            <button
              type="button"
              onClick={() => onEnrollUnknown(log)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-medium text-white hover:bg-[#1E40AF]"
            >
              <UserPlus className="h-4 w-4" />
              {t('btn_enroll_unknown')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-[#E3E6EA] bg-white px-4 text-[13px] font-medium text-[#374151] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#0C0F14] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t('btn_close')}
          </button>
        </div>
      </div>
    </div>
  );
};
