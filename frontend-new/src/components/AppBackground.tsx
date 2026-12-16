import React, { useEffect, useRef } from 'react';
import { Theme } from '../types';

interface AppBackgroundProps {
  theme: Theme;
}

/**
 * Full-bleed 60fps futuristic AI security & biometric motion video canvas
 * tuned to Ice-White (#F3F7FC) / Deep Navy (#06131F) with Emerald (#00C995 / #00F0B5) streams.
 */
export const AppBackground: React.FC<AppBackgroundProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointerRef.current = {
        x: e.clientX / Math.max(1, window.innerWidth),
        y: e.clientY / Math.max(1, window.innerHeight),
      };
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: (((i % 7) - 3) * 0.00028) || 0.00018,
      vy: (((i % 5) - 2) * 0.00024) || -0.00016,
      r: 1.5 + (i % 3) * 0.75,
    }));

    const streaks = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 57) % 100) / 100,
      y: ((i * 31) % 100) / 100,
      speed: 0.0014 + (i % 4) * 0.0006,
      len: (32 + (i % 4) * 18) * dpr,
    }));

    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const isDark = theme === 'dark';

      // Base Canvas Gradient
      const base = ctx.createLinearGradient(0, 0, w, h);
      if (isDark) {
        base.addColorStop(0, '#05101A');
        base.addColorStop(0.5, '#071726');
        base.addColorStop(1, '#040D16');
      } else {
        base.addColorStop(0, '#F3F7FC');
        base.addColorStop(0.5, '#E9F2FA');
        base.addColorStop(1, '#E2EEF8');
      }
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      const mx = (pointerRef.current.x - 0.5) * 65 * dpr;
      const my = (pointerRef.current.y - 0.5) * 45 * dpr;

      // Drifting Luminous Emerald / Teal / Cyan Orbs
      const drawOrb = (cx: number, cy: number, rad: number, c1: string) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, c1);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      };

      drawOrb(
        w * (0.78 + Math.sin(t * 0.25) * 0.07) - mx * 0.4,
        h * (0.22 + Math.cos(t * 0.22) * 0.06) - my * 0.4,
        w * 0.36,
        isDark ? 'rgba(0, 201, 149, 0.20)' : 'rgba(0, 201, 149, 0.22)'
      );
      drawOrb(
        w * (0.24 + Math.cos(t * 0.2) * 0.06) + mx * 0.35,
        h * (0.76 + Math.sin(t * 0.18) * 0.06) + my * 0.35,
        w * 0.34,
        isDark ? 'rgba(0, 191, 166, 0.16)' : 'rgba(0, 191, 166, 0.18)'
      );
      drawOrb(
        w * (0.55 + Math.sin(t * 0.15) * 0.08),
        h * (0.52 + Math.cos(t * 0.17) * 0.05),
        w * 0.28,
        isDark ? 'rgba(59, 130, 246, 0.10)' : 'rgba(59, 130, 246, 0.11)'
      );

      // Forward-moving 3D perspective security floor plane
      const horizonY = h * 0.58 + my * 0.15;
      const vpX = w * 0.56 + mx * 0.25;
      ctx.lineWidth = 1 * dpr;

      // Radiating perspective lines
      for (let i = -8; i <= 8; i++) {
        const bx = vpX + i * (w * 0.12);
        ctx.strokeStyle = isDark
          ? 'rgba(0, 240, 181, 0.08)'
          : 'rgba(0, 168, 128, 0.10)';
        ctx.beginPath();
        ctx.moveTo(vpX, horizonY);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }

      // Scrolling horizontal depth bars (video-like forward motion)
      const scrollPhase = (t * 0.38) % 1;
      for (let i = 0; i < 10; i++) {
        const p = (i + scrollPhase) / 10;
        const depth = Math.pow(p, 2.2);
        const y = horizonY + depth * (h - horizonY);
        const alpha = Math.sin(p * Math.PI) * (isDark ? 0.14 : 0.16);
        ctx.strokeStyle = isDark
          ? `rgba(0, 240, 181, ${alpha})`
          : `rgba(0, 180, 140, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Rotating Biometric Radar Rings (right-center atmospheric centerpiece)
      const rx = w * 0.72 - mx * 0.25;
      const ry = h * 0.44 - my * 0.25;
      const maxR = Math.min(w, h) * 0.28;

      ctx.save();
      ctx.translate(rx, ry);

      for (let ring = 1; ring <= 3; ring++) {
        const radius = maxR * (0.42 + ring * 0.2);
        ctx.save();
        ctx.rotate(t * (ring % 2 === 0 ? 0.18 : -0.14));
        ctx.setLineDash([12 * dpr, 10 * dpr]);
        ctx.lineWidth = 1.2 * dpr;
        ctx.strokeStyle = isDark
          ? `rgba(0, 240, 181, ${0.18 - ring * 0.03})`
          : `rgba(0, 185, 140, ${0.18 - ring * 0.03})`;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sweeping radar beam wedge
      const sweepAngle = t * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR * 1.02, sweepAngle, sweepAngle + 0.52);
      ctx.closePath();
      const wedgeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR * 1.02);
      wedgeGrad.addColorStop(
        0,
        isDark ? 'rgba(0, 240, 181, 0.14)' : 'rgba(0, 201, 149, 0.14)'
      );
      wedgeGrad.addColorStop(1, 'rgba(0, 201, 149, 0)');
      ctx.fillStyle = wedgeGrad;
      ctx.fill();

      ctx.restore();

      // Flowing Neural Silk Waves
      ctx.lineWidth = 1.4 * dpr;
      for (let wave = 0; wave < 4; wave++) {
        ctx.beginPath();
        ctx.strokeStyle = isDark
          ? `rgba(0, 240, 181, ${0.15 - wave * 0.03})`
          : `rgba(0, 185, 145, ${0.16 - wave * 0.03})`;
        for (let x = 0; x <= w; x += 24 * dpr) {
          const y =
            h * (0.24 + wave * 0.17) +
            Math.sin(x * 0.0024 + t * (0.65 + wave * 0.15) + wave * 1.2) *
              (44 * dpr) +
            Math.cos(x * 0.0012 - t * 0.35) * (22 * dpr);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Rising Vertical Optical Data Streaks
      ctx.lineWidth = 1.5 * dpr;
      streaks.forEach((s) => {
        s.y -= s.speed;
        if (s.y < -0.1) s.y = 1.1;
        const sx = s.x * w;
        const sy = s.y * h;
        const g = ctx.createLinearGradient(sx, sy, sx, sy + s.len);
        g.addColorStop(
          0,
          isDark ? 'rgba(0, 240, 181, 0.45)' : 'rgba(0, 191, 150, 0.38)'
        );
        g.addColorStop(1, 'rgba(0, 201, 149, 0)');
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + s.len);
        ctx.stroke();
      });

      // Dynamic Neural Constellation Network
      nodes.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      });

      const maxDist = Math.min(w, h) * 0.18;
      ctx.lineWidth = 0.85 * dpr;
      for (let i = 0; i < nodes.length; i++) {
        const ax = nodes[i].x * w;
        const ay = nodes[i].y * h;
        for (let j = i + 1; j < nodes.length; j++) {
          const bx = nodes[j].x * w;
          const by = nodes[j].y * h;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < maxDist) {
            const a = (1 - d / maxDist) * (isDark ? 0.22 : 0.2);
            ctx.strokeStyle = isDark
              ? `rgba(0, 240, 181, ${a})`
              : `rgba(0, 185, 140, ${a})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      nodes.forEach((p) => {
        ctx.fillStyle = isDark
          ? 'rgba(0, 240, 181, 0.5)'
          : 'rgba(0, 185, 140, 0.45)';
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
};
