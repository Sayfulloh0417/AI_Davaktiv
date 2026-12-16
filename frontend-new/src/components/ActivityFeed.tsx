import React from 'react';
import { UserPlus, ArrowDownLeft, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { AttendanceLog, Lang } from '../types';
import { useT } from '../i18n';
import { BiometricAvatar } from './BiometricAvatar';
import { StatusLabel } from './StatusLabel';

interface ActivityFeedProps {
  lang: Lang;
  logs: AttendanceLog[];
  onInspectLog: (log: AttendanceLog) => void;
  onEnrollUnknown: (log: AttendanceLog) => void;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  lang,
  logs,
  onInspectLog,
  onEnrollUnknown,
}) => {
  const t = useT(lang);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#16334A]">
        <h3 className="font-display text-base font-semibold text-[#101D2D] dark:text-white">
          {t('recent_events_title')}
        </h3>
        <span className="font-mono text-xs font-semibold text-[#00C995] tabular-nums">
          {logs.length}
        </span>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[430px] pr-1">
        {logs.slice(0, 12).map((log) => {
          const isUnknown = !log.is_known;
          const timeStr = new Date(log.timestamp).toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          return (
            <div
              key={log.id}
              onClick={() => onInspectLog(log)}
              className={`group cursor-pointer rounded-xl border p-3 transition-all ${
                isUnknown
                  ? 'border-rose-200/80 bg-rose-50/40 hover:border-[#F43F5E]/50 dark:border-rose-900/40 dark:bg-rose-950/20'
                  : 'border-slate-200/70 bg-[#F3F7FC]/60 hover:border-[#00C995]/50 hover:bg-white dark:border-[#16334A] dark:bg-[#061522]/70 dark:hover:bg-[#081B2A]'
              }`}
            >
              <div className="flex items-start gap-3">
                <BiometricAvatar
                  name={log.employee_name}
                  photoUrl={log.snapshot_path}
                  seed={log.avatar_seed}
                  isKnown={log.is_known}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[#101D2D] dark:text-white">
                      {log.is_known
                        ? log.employee_name
                        : `${t('status_unknown')} #${log.id}`}
                    </p>
                    <span className="shrink-0 font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums">
                      {timeStr}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#718096] dark:text-slate-400">
                      {isUnknown ? (
                        <AlertTriangle className="h-3 w-3 text-[#F43F5E]" />
                      ) : log.direction === 'IN' ? (
                        <ArrowDownLeft className="h-3 w-3 text-[#00C995]" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3 text-[#3B82F6]" />
                      )}
                      {log.camera_id} · {Math.round(log.confidence * 100)}%
                    </span>

                    <StatusLabel
                      status={log.is_known ? log.status : 'unknown'}
                      label={
                        log.is_known
                          ? t(`status_${log.status}`)
                          : t('status_unknown')
                      }
                    />
                  </div>

                  {isUnknown && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEnrollUnknown(log);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#081B2A] px-2.5 py-1 text-[11px] font-semibold text-[#00F0B5] hover:bg-[#0B2231] transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="h-3 w-3" />
                      {t('unknown_register')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
