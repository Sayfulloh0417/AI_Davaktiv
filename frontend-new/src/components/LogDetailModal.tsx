import React from 'react';
import { X, Send, UserPlus, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { AttendanceLog, Lang } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from './BiometricAvatar';
import { StatusLabel } from './StatusLabel';

interface LogDetailModalProps {
  log: AttendanceLog | null;
  matchThreshold: number;
  lang: Lang;
  onClose: () => void;
  onEnrollUnknown?: (log: AttendanceLog) => void;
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

  const formattedTime = new Date(log.timestamp).toLocaleString(
    lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ',
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }
  );

  const confidencePct = Math.round(log.confidence * 100);
  const thresholdPct = Math.round(matchThreshold * 100);
  const statusLabel = !log.is_known
    ? t('status_unknown')
    : t(`status_${log.status}`);

  const telegramHeadline = log.is_known
    ? log.direction === 'IN'
      ? lang === 'ru'
        ? 'Сотрудник вошёл'
        : lang === 'en'
          ? 'Employee Entered'
          : 'Xodim kirdi'
      : lang === 'ru'
        ? 'Сотрудник вышел'
        : lang === 'en'
          ? 'Employee Exited'
          : 'Xodim chiqdi'
    : lang === 'ru'
      ? 'Обнаружено неизвестное лицо'
      : lang === 'en'
        ? 'Unknown Person Detected'
        : "Noma'lum shaxs aniqlandi";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061522]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#16334A] dark:bg-[#081B2A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-[#16334A]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
              {t('modal_log_title')}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400 tabular-nums">
              LOG #{log.id} · {formattedTime}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#718096] hover:bg-[#F3F7FC] hover:text-[#101D2D] dark:hover:bg-[#0B2231] dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-12">
          {/* Left Column: Cropped face + metrics */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex flex-col items-center rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-5 dark:border-[#16334A] dark:bg-[#061522]">
              <span className="mb-3 text-xs font-medium text-[#718096] dark:text-slate-400">
                {t('modal_cropped_face')}
              </span>
              <BiometricAvatar
                name={log.employee_name}
                photoUrl={log.snapshot_path}
                seed={log.avatar_seed}
                isKnown={log.is_known}
                size="xl"
                showLandmarks
              />
              <div className="mt-4 text-center">
                <p className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
                  {log.is_known ? log.employee_name : t('status_unknown')}
                </p>
                <p className="mt-0.5 text-xs text-[#718096] dark:text-slate-400">
                  {log.is_known
                    ? `${log.employee_position} · ${log.employee_id_number}`
                    : `${t('modal_camera')}: ${log.camera_id}`}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200/80 p-4 dark:border-[#16334A] text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#718096] dark:text-slate-400">{t('col_status')}</span>
                <StatusLabel
                  status={log.is_known ? log.status : 'unknown'}
                  label={statusLabel}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#718096] dark:text-slate-400">{t('col_direction')}</span>
                <span className="inline-flex items-center gap-1 font-mono font-medium text-[#101D2D] dark:text-white">
                  {log.direction === 'IN' ? (
                    <ArrowDownLeft className="h-3.5 w-3.5 text-[#00C995]" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#3B82F6]" />
                  )}
                  {log.direction} ({log.camera_id})
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[#718096] dark:text-slate-400">{t('col_confidence')}</span>
                  <span className="font-mono font-semibold text-[#101D2D] dark:text-[#00F0B5] tabular-nums">
                    {confidencePct}% (min {thresholdPct}%)
                  </span>
                </div>
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#061522]">
                  <div
                    className={`h-full rounded-full ${
                      log.is_known ? 'bg-[#00C995]' : 'bg-[#F43F5E]'
                    }`}
                    style={{ width: `${Math.min(100, confidencePct)}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#101D2D] dark:bg-white"
                    style={{ left: `${thresholdPct}%` }}
                    title={`${t('modal_threshold')}: ${thresholdPct}%`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#16334A]">
                <span className="text-[#718096] dark:text-slate-400">{t('modal_bbox')}</span>
                <span className="font-mono text-[11px] text-[#101D2D] dark:text-slate-300 tabular-nums">
                  [{log.bbox.join(', ')}]
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Annotated full frame + Telegram preview */}
          <div className="md:col-span-7 flex flex-col justify-between gap-4">
            <div>
              <span className="mb-2 block text-xs font-medium text-[#718096] dark:text-slate-400">
                {t('modal_full_frame')}
              </span>
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-[#061522] dark:border-[#16334A]">
                {log.frame_path ? (
                  <img
                    src={log.frame_path}
                    alt="Annotated camera frame"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <svg viewBox="0 0 640 360" className="h-full w-full">
                    <defs>
                      <linearGradient id="frameBg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#040F19" />
                        <stop offset="100%" stopColor="#0B2231" />
                      </linearGradient>
                    </defs>
                    <rect width="640" height="360" fill="url(#frameBg)" />
                    <line x1="0" y1="0" x2="320" y2="155" stroke="#16334A" strokeWidth="1" />
                    <line x1="640" y1="0" x2="320" y2="155" stroke="#16334A" strokeWidth="1" />
                    <line x1="0" y1="360" x2="320" y2="155" stroke="#16334A" strokeWidth="1" />
                    <line x1="640" y1="360" x2="320" y2="155" stroke="#16334A" strokeWidth="1" />
                    <rect
                      x="210"
                      y="55"
                      width="220"
                      height="250"
                      fill="none"
                      stroke="#16334A"
                      strokeWidth="2"
                    />
                    <ellipse cx="320" cy="172" rx="44" ry="56" fill="#18364F" />
                    <path d="M245 315 C255 240, 385 240, 395 315 Z" fill="#0E2234" />

                    {/* Real bbox overlay */}
                    <rect
                      x={log.bbox[0]}
                      y={log.bbox[1]}
                      width={log.bbox[2] - log.bbox[0]}
                      height={log.bbox[3] - log.bbox[1]}
                      fill="none"
                      stroke={log.is_known ? '#00F0B5' : '#F43F5E'}
                      strokeWidth="2.5"
                    />
                    <rect
                      x={log.bbox[0]}
                      y={log.bbox[1] - 24}
                      width="190"
                      height="22"
                      fill="#061522"
                      fillOpacity="0.9"
                    />
                    <text
                      x={log.bbox[0] + 8}
                      y={log.bbox[1] - 9}
                      fill={log.is_known ? '#00F0B5' : '#F43F5E'}
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {log.is_known ? log.employee_name : 'UNKNOWN'} ({confidencePct}%)
                    </text>

                    {/* 5 ArcFace landmarks */}
                    <circle cx="304" cy="160" r="3" fill="#00F0B5" />
                    <circle cx="336" cy="160" r="3" fill="#00F0B5" />
                    <circle cx="320" cy="176" r="3" fill="#00F0B5" />
                    <circle cx="308" cy="194" r="3" fill="#00F0B5" />
                    <circle cx="332" cy="194" r="3" fill="#00F0B5" />
                  </svg>
                )}
              </div>
            </div>

            {/* Telegram Channel Notification Preview */}
            <div className="rounded-xl border border-slate-200/80 bg-[#F3F7FC] p-4 dark:border-[#16334A] dark:bg-[#061522]">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#00C995]">
                <Send className="h-3.5 w-3.5" />
                <span>{t('modal_telegram_preview')}</span>
              </div>
              <div className="text-xs leading-relaxed text-[#718096] dark:text-slate-300 space-y-1 font-mono">
                <p className="font-semibold text-[#101D2D] dark:text-white">
                  {telegramHeadline}
                </p>
                <p>
                  {log.is_known
                    ? `${log.employee_name} (${log.employee_position})`
                    : 'DavAktiv_AI · Unregistered face'}
                </p>
                <p>
                  {formattedTime} · {log.camera_id} · {confidencePct}%
                </p>
              </div>
            </div>

            {!log.is_known && onEnrollUnknown && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onEnrollUnknown(log)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C995] to-[#00BFA6] px-4 py-2 text-xs font-semibold text-[#061522] hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {t('unknown_register')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
