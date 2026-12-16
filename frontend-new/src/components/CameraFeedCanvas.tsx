import React, { useEffect, useRef, useState } from 'react';
import { VideoOff, ScanFace, Camera } from 'lucide-react';
import { AttendanceLog, BackendConfig, CameraInfo, Lang } from '../types';
import { useT } from '../i18n';

interface CameraFeedCanvasProps {
  camera: CameraInfo;
  config: BackendConfig;
  lang: Lang;
  latestEvent?: AttendanceLog | null;
  compact?: boolean;
}

export const CameraFeedCanvas: React.FC<CameraFeedCanvasProps> = ({
  camera,
  config,
  lang,
  latestEvent,
  compact = false,
}) => {
  const t = useT(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [liveFrameSrc, setLiveFrameSrc] = useState<string | null>(null);
  const [streamError, setStreamError] = useState(false);
  const [useWebcam, setUseWebcam] = useState(false);
  const [webcamError, setWebcamError] = useState(false);

  // Optional real webcam stream in Demo mode
  useEffect(() => {
    if (!useWebcam || !camera.running || config.mode !== 'demo') {
      return;
    }

    let mediaStream: MediaStream | null = null;
    let active = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user', width: 640, height: 360 } })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        mediaStream = stream;
        setWebcamError(false);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (active) {
          setWebcamError(true);
          setUseWebcam(false);
        }
      });

    return () => {
      active = false;
      if (mediaStream) {
        mediaStream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, [useWebcam, camera.running, config.mode]);

  // Live FastAPI WebSocket stream
  useEffect(() => {
    if (config.mode !== 'live' || !camera.running) {
      setLiveFrameSrc(null);
      setStreamError(false);
      return;
    }

    const wsBase = config.apiUrl.replace(/^http/, 'ws');
    const ws = new WebSocket(`${wsBase}/api/camera/stream/${camera.id}`);

    ws.onmessage = (event) => {
      setStreamError(false);
      if (typeof event.data === 'string') {
        if (event.data.startsWith('data:image')) {
          setLiveFrameSrc(event.data);
          return;
        }
        try {
          const msg = JSON.parse(event.data);
          if (msg && typeof msg.frame === 'string') {
            setLiveFrameSrc(`data:image/jpeg;base64,${msg.frame}`);
          }
        } catch {
          setLiveFrameSrc(`data:image/jpeg;base64,${event.data}`);
        }
      } else if (event.data instanceof Blob) {
        const url = URL.createObjectURL(event.data);
        setLiveFrameSrc((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
      }
    };

    ws.onerror = () => setStreamError(true);

    return () => ws.close();
  }, [camera.id, camera.running, config.apiUrl, config.mode]);

  // High-craft procedural RTSP + YuNet / ArcFace canvas simulation
  useEffect(() => {
    if (config.mode !== 'demo' || !camera.running || useWebcam) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;

      // Deep navy optical security corridor gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (camera.id === 'cam_in') {
        bgGrad.addColorStop(0, '#040F19');
        bgGrad.addColorStop(0.5, '#081B2A');
        bgGrad.addColorStop(1, '#040D16');
      } else {
        bgGrad.addColorStop(0, '#05121D');
        bgGrad.addColorStop(0.5, '#0B2231');
        bgGrad.addColorStop(1, '#040E18');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Architectural perspective lines
      const vx = w * 0.5;
      const vy = h * 0.44;
      ctx.strokeStyle = 'rgba(0, 201, 149, 0.14)';
      ctx.lineWidth = 1;
      [
        [0, 0],
        [w, 0],
        [0, h],
        [w, h],
        [w * 0.18, 0],
        [w * 0.82, 0],
      ].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(vx, vy);
        ctx.stroke();
      });

      // Security glass partition frame
      ctx.strokeStyle = 'rgba(0, 240, 181, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w * 0.29, h * 0.12, w * 0.42, h * 0.72);

      // Overhead ceiling light strips
      for (let i = 0; i < 4; i++) {
        const ly = h * (0.06 + i * 0.08);
        const lw = w * (0.34 - i * 0.065);
        ctx.fillStyle = `rgba(226, 248, 243, ${0.18 - i * 0.035})`;
        ctx.fillRect(vx - lw / 2, ly, lw, 3);
      }

      const msSinceEvent = latestEvent
        ? Date.now() - new Date(latestEvent.timestamp).getTime()
        : 999999;
      const hasRecentEvent = msSinceEvent < 12000;

      const swayX = Math.sin(elapsed * 1.15) * 14;
      const swayY = Math.cos(elapsed * 2.3) * 2.5;
      const depthScale = hasRecentEvent
        ? 1.04
        : 0.9 + Math.sin(elapsed * 0.5) * 0.08;

      const px = vx + swayX;
      const py = h * 0.52 + swayY;

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(depthScale, depthScale);

      const halo = ctx.createRadialGradient(0, 12, 10, 0, 12, 95);
      halo.addColorStop(0, 'rgba(0, 201, 149, 0.16)');
      halo.addColorStop(1, 'rgba(0, 201, 149, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 12, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(14, 34, 52, 0.96)';
      ctx.beginPath();
      ctx.ellipse(0, 74, 62, 38, 0, Math.PI, 0);
      ctx.fillRect(-62, 74, 124, 54);
      ctx.fill();

      ctx.fillStyle = 'rgba(24, 54, 79, 0.98)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 33, 43, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 240, 181, 0.32)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 32, 0, 0, Math.PI * 2);
      ctx.moveTo(-23, -4);
      ctx.lineTo(23, -4);
      ctx.moveTo(0, -30);
      ctx.lineTo(0, 34);
      ctx.stroke();

      const isKnown = hasRecentEvent ? latestEvent!.is_known : true;
      const boxColor = isKnown ? '#00F0B5' : '#F43F5E';
      const boxW = 94;
      const boxH = 116;
      const bx = -boxW / 2;
      const by = -boxH / 2 - 4;

      if (hasRecentEvent && msSinceEvent < 2500) {
        const pulseAlpha = Math.max(0, 1 - msSinceEvent / 2500) * 0.65;
        ctx.strokeStyle = isKnown
          ? `rgba(0, 240, 181, ${pulseAlpha})`
          : `rgba(244, 63, 94, ${pulseAlpha})`;
        ctx.lineWidth = 2;
        const pad = (msSinceEvent / 2500) * 24;
        ctx.strokeRect(bx - pad, by - pad, boxW + pad * 2, boxH + pad * 2);
      }

      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 1.8;
      const cornerLen = 15;
      const drawCorner = (x: number, y: number, dx: number, dy: number) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * cornerLen, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * cornerLen);
        ctx.stroke();
      };
      drawCorner(bx, by, 1, 1);
      drawCorner(bx + boxW, by, -1, 1);
      drawCorner(bx, by + boxH, 1, -1);
      drawCorner(bx + boxW, by + boxH, -1, -1);

      ctx.strokeStyle = isKnown
        ? 'rgba(0, 201, 149, 0.25)'
        : 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, boxW, boxH);

      const landmarks = [
        [-11, -10],
        [11, -10],
        [0, 3],
        [-9, 17],
        [9, 17],
      ];
      ctx.fillStyle = '#00F0B5';
      landmarks.forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      const labelText = hasRecentEvent
        ? latestEvent!.is_known
          ? `${latestEvent!.employee_name} · ${Math.round(latestEvent!.confidence * 100)}%`
          : `UNKNOWN · ${Math.round(latestEvent!.confidence * 100)}%`
        : camera.id === 'cam_in'
          ? 'Optical Lock · Ready'
          : 'Exit Gate · Monitoring';

      ctx.font = '600 10px "JetBrains Mono", monospace';
      const textW = ctx.measureText(labelText).width;
      ctx.fillStyle = 'rgba(6, 21, 34, 0.88)';
      ctx.fillRect(bx, by - 21, textW + 12, 18);
      ctx.fillStyle = boxColor;
      ctx.fillText(labelText, bx + 6, by - 8);

      ctx.restore();

      const scanY = (elapsed * 58) % h;
      const scanGrad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 2);
      scanGrad.addColorStop(0, 'rgba(0, 201, 149, 0)');
      scanGrad.addColorStop(1, 'rgba(0, 240, 181, 0.14)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 14, w, 16);

      ctx.fillStyle = 'rgba(6, 21, 34, 0.82)';
      ctx.fillRect(10, 10, 182, 22);
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#00F0B5';
      ctx.fillText(
        `${camera.id.toUpperCase()} · ${camera.resolution} · ${camera.fps}fps`,
        16,
        24
      );

      const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
      ctx.fillStyle = 'rgba(6, 21, 34, 0.82)';
      ctx.fillRect(w - 84, 10, 74, 22);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(ts, w - 75, 24);

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [camera.id, camera.fps, camera.resolution, camera.running, config.mode, latestEvent, useWebcam]);

  const title =
    lang === 'ru' ? camera.name_ru : lang === 'en' ? camera.name_en : camera.name_uz;

  return (
    <div
      className={`group relative w-full overflow-hidden rounded-xl bg-[#061522] border border-slate-200/80 dark:border-[#16334A] ${
        compact ? 'aspect-video' : 'aspect-[16/9]'
      }`}
    >
      {config.mode === 'demo' && camera.running && (
        <button
          type="button"
          onClick={() => setUseWebcam((w) => !w)}
          className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-lg border border-[#00C995]/30 bg-[#061522]/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:border-[#00F0B5] transition-colors"
        >
          <Camera className="h-3 w-3 text-[#00F0B5]" />
          <span>{useWebcam ? t('cam_use_sim') : t('cam_use_webcam')}</span>
        </button>
      )}

      {!camera.running ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950 text-slate-400">
          <VideoOff className="h-7 w-7 text-slate-500" />
          <span className="text-xs font-medium text-slate-300">{title}</span>
          <span className="font-mono text-[11px] text-slate-500">
            {t('cam_stopped')}
          </span>
        </div>
      ) : config.mode === 'live' ? (
        liveFrameSrc && !streamError ? (
          <img
            src={liveFrameSrc}
            alt={title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950 text-slate-400">
            <ScanFace className="h-7 w-7 text-blue-400" />
            <span className="text-xs font-medium text-slate-300">{title}</span>
            <span className="font-mono text-[11px] text-slate-500">
              {streamError
                ? `RTSP stream unavailable (${config.apiUrl})`
                : `Connecting to ${camera.id}...`}
            </span>
          </div>
        )
      ) : useWebcam && !webcamError ? (
        <div className="relative h-full w-full">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover -scale-x-100"
          />
          {/* Biometric HUD overlay over real webcam */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-36 w-28 border-2 border-emerald-400/80 rounded-sm relative">
              <span className="absolute -top-5 left-0 bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                YuNet · Live Webcam
              </span>
            </div>
          </div>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
};
