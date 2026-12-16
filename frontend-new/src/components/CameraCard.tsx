import React, { useEffect, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Play,
  Square,
  UserRoundCheck,
  UserRoundX,
  ArrowUpRight,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { AttendanceLog, BackendConfig, CameraId, CameraInfo, Lang } from '../types';
import { useT } from '../i18n';
import { CameraFeedCanvas } from './CameraFeedCanvas';

interface CameraCardProps {
  camera: CameraInfo;
  config: BackendConfig;
  lang: Lang;
  latestEvent?: AttendanceLog | null;
  onToggleCamera?: (camId: CameraId) => void;
  onSimulatePass?: (known: boolean, camId: CameraId) => void;
}

export const CameraCard: React.FC<CameraCardProps> = ({
  camera,
  config,
  lang,
  latestEvent,
  onToggleCamera,
  onSimulatePass,
}) => {
  const t = useT(lang);
  const [fullscreen, setFullscreen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB', { hour12: false }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const title =
    lang === 'ru' ? camera.name_ru : lang === 'en' ? camera.name_en : camera.name_uz;

  const isConnected = camera.running && (camera.connected || config.mode === 'demo');

  return (
    <>
      <div className="rounded-2xl border border-slate-200/80 bg-white/78 backdrop-blur-xl p-4 shadow-[0_4px_24px_rgba(16,29,45,0.05)] dark:border-[#16334A] dark:bg-[#0B1D2E]/78">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {camera.running && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00C995] opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  camera.running ? 'bg-[#00C995]' : 'bg-rose-500'
                }`}
              />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-semibold text-[#101D2D] dark:text-white">
                {title}
              </h3>
              <p className="truncate font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums">
                {camera.direction === 'IN' ? t('cam_direction_in') : t('cam_direction_out')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[11px] font-medium ${
                isConnected
                  ? 'bg-[#00C995]/10 text-[#059669] dark:text-[#00F0B5]'
                  : 'bg-rose-500/10 text-[#F43F5E]'
              }`}
            >
              {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {camera.running ? 'LIVE' : 'OFF'}
            </span>

            {onToggleCamera && (
              <button
                type="button"
                onClick={() => onToggleCamera(camera.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-[#F3F7FC] text-[#101D2D] hover:border-[#00C995]/50 dark:border-[#16334A] dark:bg-[#061522] dark:text-slate-200 transition-colors"
                title={camera.running ? t('btn_stop_cameras') : t('btn_start_cameras')}
                aria-label={camera.running ? t('btn_stop_cameras') : t('btn_start_cameras')}
              >
                {camera.running ? (
                  <Square className="h-3.5 w-3.5 text-[#F43F5E]" />
                ) : (
                  <Play className="h-3.5 w-3.5 text-[#00C995]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-[#F3F7FC] text-[#101D2D] hover:border-[#00C995]/50 dark:border-[#16334A] dark:bg-[#061522] dark:text-slate-200 transition-colors"
              title={t('camera_fullscreen')}
              aria-label={t('camera_fullscreen')}
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <CameraFeedCanvas
          camera={camera}
          config={config}
          lang={lang}
          latestEvent={latestEvent}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#16334A]">
          <div className="flex items-center gap-3 font-mono text-[11px] text-[#718096] dark:text-slate-400 tabular-nums">
            <span>{clock}</span>
            <span>·</span>
            <span>
              {t('cam_detections')}:{' '}
              <strong className="text-[#101D2D] dark:text-[#00F0B5]">
                {camera.detections_today}
              </strong>
            </span>
          </div>

          {config.mode === 'demo' && camera.running && onSimulatePass && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSimulatePass(true, camera.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#00C995]/12 px-2.5 py-1 text-[11px] font-semibold text-[#059669] hover:bg-[#00C995]/20 dark:text-[#00F0B5] transition-colors whitespace-nowrap"
              >
                {camera.direction === 'IN' ? (
                  <UserRoundCheck className="h-3 w-3" />
                ) : (
                  <ArrowUpRight className="h-3 w-3" />
                )}
                {t('btn_simulate_pass')}
              </button>
              <button
                type="button"
                onClick={() => onSimulatePass(false, camera.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-[#F43F5E] hover:bg-rose-500/20 transition-colors whitespace-nowrap"
              >
                <UserRoundX className="h-3 w-3" />
                {t('btn_simulate_unknown')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Camera Preview Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061522]/85 p-4 backdrop-blur-md"
          onClick={() => setFullscreen(false)}
        >
          <div
            className="w-full max-w-5xl rounded-2xl border border-[#00C995]/30 bg-[#081B2A] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#00F0B5]" />
                <h3 className="font-display text-base font-semibold text-white">
                  {title}
                </h3>
                <span className="font-mono text-xs text-[#00C995]">
                  {camera.rtsp_url}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#16334A] bg-[#0B2231] px-3 py-1.5 text-xs font-medium text-white hover:border-[#00C995]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <CameraFeedCanvas
              camera={camera}
              config={config}
              lang={lang}
              latestEvent={latestEvent}
            />
          </div>
        </div>
      )}
    </>
  );
};
