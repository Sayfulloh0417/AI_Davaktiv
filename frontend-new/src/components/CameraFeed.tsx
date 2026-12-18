import React, { useEffect, useState } from 'react';
import { VideoOff, Power, Maximize2 } from 'lucide-react';
import { AttendanceLog, BackendConfig, CameraInfo, Lang } from '../types';
import { ASSET_CAM_IN, ASSET_CAM_OUT } from '../data/demoData';
import { formatTimeShort, useT } from '../i18n';

interface CameraFeedProps {
  camera: CameraInfo;
  config: BackendConfig;
  lang: Lang;
  latestEvent?: AttendanceLog | null;
  onToggleCamera: () => void;
  onInspectLog?: (log: AttendanceLog) => void;
  onExpand?: () => void;
  tall?: boolean;
}

export const CameraFeed: React.FC<CameraFeedProps> = ({
  camera,
  config,
  lang,
  latestEvent,
  onToggleCamera,
  onInspectLog,
  onExpand,
  tall = false,
}) => {
  const t = useT(lang);
  const [liveSrc, setLiveSrc] = useState<string | null>(null);
  const [streamError, setStreamError] = useState(false);
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString('en-GB'));

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Real FastAPI WebSocket stream when in Live mode
  useEffect(() => {
    if (config.mode !== 'live' || !camera.running) {
      setLiveSrc(null);
      setStreamError(false);
      return;
    }
    const wsBase = config.apiUrl.replace(/^http/, 'ws');
    const ws = new WebSocket(`${wsBase}/api/camera/stream/${camera.id}`);
    ws.onmessage = (ev) => {
      setStreamError(false);
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.frame) setLiveSrc(`data:image/jpeg;base64,${msg.frame}`);
      } catch {
        // ignore non-json message
      }
    };
    ws.onerror = () => setStreamError(true);
    return () => ws.close();
  }, [config.mode, config.apiUrl, camera.id, camera.running]);

  const title =
    lang === 'ru' ? camera.name_ru : lang === 'en' ? camera.name_en : camera.name_uz;
  const fallbackScene = camera.id === 'cam_in' ? ASSET_CAM_IN : ASSET_CAM_OUT;
  const imgSrc = config.mode === 'live' ? liveSrc : fallbackScene;

  return (
    <div className="overflow-hidden rounded-xl border border-indigo-200/70 bg-white/80 shadow-[0_8px_30px_-18px_rgba(79,70,229,0.22)] backdrop-blur-lg dark:border-indigo-400/20 dark:bg-[#10182C]/78">
      <div className="flex items-center justify-between gap-3 border-b border-indigo-100/90 px-4 py-3 dark:border-indigo-500/15">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
            <span className="text-indigo-300 dark:text-indigo-500/50" aria-hidden="true">·</span>
            <span className={`text-xs font-medium ${camera.direction === 'IN' ? 'text-teal-700 dark:text-teal-300' : 'text-indigo-700 dark:text-sky-300'}`}>
              {camera.direction === 'IN' ? t('dir_in') : t('dir_out')}
            </span>
          </div>
          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {camera.running ? `${camera.resolution || '1920×1080'} · ${camera.fps || 25} fps` : t('cameras_stopped')}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label={`${title} — kattalashtirish`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200/75 text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-500/25 dark:text-sky-300 dark:hover:bg-indigo-500/15"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCamera}
            aria-label={camera.running ? t('cameras_stop') : t('cameras_start')}
            className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors ${
              camera.running
                ? 'border border-emerald-300/80 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white hover:brightness-110'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {camera.running ? t('cameras_active') : t('cameras_start')}
          </button>
        </div>
      </div>

      <div
        className={`relative w-full overflow-hidden bg-slate-900 ${
          tall ? 'aspect-[16/9]' : 'aspect-[16/9]'
        }`}
      >
        {camera.running && imgSrc && !streamError ? (
          <>
            <img
              src={imgSrc}
              alt={title}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover ${
                camera.id === 'cam_in' ? 'object-[22%_center]' : 'object-center'
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25" />

            {/* Clean minimal camera timestamp & source label */}
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 font-mono text-[11px] font-medium text-white/95">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <span>{camera.id === 'cam_in' ? 'CAM-01' : 'CAM-02'}</span>
              <span className="opacity-60">/</span>
              <span>{clock}</span>
            </div>

            {/* Subtle face detection framing overlay from latest event */}
            {latestEvent && (
              <button
                type="button"
                onClick={() => onInspectLog?.(latestEvent)}
                className="group absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-md bg-black/65 px-3 py-2 text-left text-white backdrop-blur-sm transition-colors hover:bg-black/80"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">
                    {latestEvent.is_known && latestEvent.employee_name
                      ? latestEvent.employee_name
                      : t('status_unknown')}
                  </p>
                  <p className="font-mono text-[11px] text-white/75 tabular-nums">
                    {formatTimeShort(latestEvent.timestamp)} · {Math.round(latestEvent.confidence * 100)}%
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-medium ${
                    latestEvent.is_known ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {latestEvent.is_known
                    ? latestEvent.status === 'late'
                      ? t('status_late')
                      : t('status_on_time')
                    : t('filter_unknown')}
                </span>
              </button>
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-slate-400">
            <VideoOff className="h-7 w-7 opacity-60" />
            <p className="text-xs font-medium text-slate-300">
              {streamError
                ? 'Backend WebSocket oqimiga ulanib bo‘lmadi'
                : t('cameras_stopped')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
