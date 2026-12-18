import React from 'react';
import { Play, UserPlus } from 'lucide-react';
import { AttendanceLog, BackendConfig, CameraId, CameraInfo, Lang } from '../types';
import { formatTimeShort, useT } from '../i18n';
import { CameraFeed } from '../components/CameraFeed';

interface CamerasPageProps {
  lang: Lang;
  config: BackendConfig;
  cameras: CameraInfo[];
  todayLogs: AttendanceLog[];
  onToggleSingleCamera: (camId: CameraId) => void;
  onSimulatePass: (known: boolean, cameraId?: CameraId) => void;
  onInspectLog: (log: AttendanceLog) => void;
}

export const CamerasPage: React.FC<CamerasPageProps> = ({
  lang,
  config,
  cameras,
  todayLogs,
  onToggleSingleCamera,
  onSimulatePass,
  onInspectLog,
}) => {
  const t = useT(lang);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#5A6577] dark:text-slate-400">
          Kirish va chiqish eshiklaridagi IP-kameralar (RTSP / WebSocket).
        </p>

        {config.mode === 'demo' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSimulatePass(true, 'cam_in')}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Play className="h-3 w-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
              {t('btn_sim_known')}
            </button>
            <button
              type="button"
              onClick={() => onSimulatePass(false, 'cam_in')}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E3E6EA] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-[#2A3342] dark:bg-[#141922] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <UserPlus className="h-3 w-3 text-red-600 dark:text-red-400" />
              {t('btn_sim_unknown')}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {cameras.map((cam) => {
          const camLogs = todayLogs.filter((l) => l.camera_id === cam.id);
          const latest = camLogs[0] ?? null;

          return (
            <div key={cam.id} className="space-y-3">
              <CameraFeed
                camera={cam}
                config={config}
                lang={lang}
                latestEvent={latest}
                onToggleCamera={() => onToggleSingleCamera(cam.id)}
                onInspectLog={onInspectLog}
                tall
              />

              <div className="grid grid-cols-3 divide-x divide-[#E3E6EA] rounded-lg border border-[#E3E6EA] bg-white text-xs dark:divide-[#232A36] dark:border-[#232A36] dark:bg-[#141922]">
                <div className="px-4 py-3">
                  <p className="text-[#5A6577] dark:text-slate-400">Bugungi aniqlashlar</p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-slate-100">
                    {camLogs.length}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[#5A6577] dark:text-slate-400">Oxirgi hodisa</p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-slate-100">
                    {formatTimeShort(latest?.timestamp)}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[#5A6577] dark:text-slate-400">RTSP manzil</p>
                  <p className="mt-1 truncate font-mono text-[11px] text-[#374151] dark:text-slate-300" title={cam.rtsp_url}>
                    {cam.rtsp_url.replace('rtsp://', '')}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
