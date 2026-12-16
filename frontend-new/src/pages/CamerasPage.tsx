import React from 'react';
import { motion } from 'motion/react';
import { AttendanceLog, BackendConfig, CameraId, CameraInfo, Lang } from '../types';
import { useT } from '../i18n';
import { CameraCard } from '../components/CameraCard';
import { StatusLabel } from '../components/StatusLabel';

interface CamerasPageProps {
  lang: Lang;
  config: BackendConfig;
  cameras: CameraInfo[];
  logs: AttendanceLog[];
  onToggleSingleCamera: (camId: CameraId) => void;
  onSimulatePass: (known: boolean, camId: CameraId) => void;
  onInspectLog: (log: AttendanceLog) => void;
}

export const CamerasPage: React.FC<CamerasPageProps> = ({
  lang,
  config,
  cameras,
  logs,
  onToggleSingleCamera,
  onSimulatePass,
  onInspectLog,
}) => {
  const t = useT(lang);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2D] dark:text-white">
          {t('section_cameras')}
        </h1>
        <p className="mt-0.5 font-mono text-xs text-[#718096] dark:text-slate-400">
          {cameras.filter((c) => c.running).length} / {cameras.length} {t('cam_connected')}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 grid gap-6">
          {cameras.map((cam) => {
            const latestEvent = logs.find((l) => l.camera_id === cam.id) ?? null;
            return (
              <CameraCard
                key={cam.id}
                camera={cam}
                config={config}
                lang={lang}
                latestEvent={latestEvent}
                onToggleCamera={onToggleSingleCamera}
                onSimulatePass={onSimulatePass}
              />
            );
          })}
        </div>

        {/* Live stream event log */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-5 shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78 h-fit">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#16334A]">
            <h3 className="font-display text-sm font-semibold text-[#101D2D] dark:text-white">
              {t('view_raw_logs')}
            </h3>
            <span className="font-mono text-xs font-semibold text-[#00C995] tabular-nums">
              {logs.length}
            </span>
          </div>
          <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
            {logs.slice(0, 14).map((log) => (
              <button
                key={log.id}
                type="button"
                onClick={() => onInspectLog(log)}
                className="w-full text-left rounded-xl border border-slate-200/75 bg-[#F3F7FC]/70 p-3 hover:border-[#00C995]/50 hover:bg-white dark:border-[#16334A] dark:bg-[#061522] dark:hover:bg-[#081B2A] transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[#101D2D] dark:text-white">
                    {log.is_known ? log.employee_name : `${t('status_unknown')} #${log.id}`}
                  </span>
                  <span className="font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString('en-GB')}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums">
                    {log.camera_id} · {Math.round(log.confidence * 100)}%
                  </span>
                  <StatusLabel
                    status={log.is_known ? log.status : 'unknown'}
                    label={log.is_known ? t(`status_${log.status}`) : t('status_unknown')}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
