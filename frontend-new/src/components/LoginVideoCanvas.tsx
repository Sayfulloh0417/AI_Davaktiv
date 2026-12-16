import React, { useEffect, useRef } from 'react';
import { Theme } from '../types';

interface LoginVideoCanvasProps {
  theme: Theme;
}

/**
 * Full-bleed 60fps Obsidian & Champagne-Gold 3D biometric optical scanner film.
 */
export const LoginVideoCanvas: React.FC<LoginVideoCanvasProps> = ({ theme }) => {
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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    interface Node3D {
      x: number;
      y: number;
      z: number;
      landmark?: boolean;
    }
    const nodes: Node3D[] = [];
    const rings = 13;
    const segments = 18;
    for (let r = 1; r < rings; r++) {
      const phi = (r / rings) * Math.PI;
      for (let s = 0; s < segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const x = Math.sin(phi) * Math.cos(theta) * 0.76;
        const y = Math.cos(phi) * 1.06;
        const z = Math.sin(phi) * Math.sin(theta) * 0.74;
        if (z > -0.28) {
          nodes.push({ x, y, z });
        }
      }
    }

    const keyPoints: [number, number, number][] = [
      [-0.24, -0.18, 0.73],
      [0.24, -0.18, 0.73],
      [0, 0.04, 0.86],
      [-0.19, 0.34, 0.71],
      [0.19, 0.34, 0.71],
    ];
    keyPoints.forEach(([x, y, z]) => nodes.push({ x, y, z, landmark: true }));

    const dust = Array.from({ length: 64 }, (_, i) => ({
      x: (i * 83) % 100,
      y: (i * 47) % 100,
      speed: 0.006 + (i % 5) * 0.003,
      size: 0.9 + (i % 3) * 0.6,
    }));

    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const isDark = theme === 'dark';

      // Rich Obsidian or Warm Limestone canvas base
      const bg = ctx.createRadialGradient(
        w * 0.32,
        h * 0.45,
        w * 0.04,
        w * 0.5,
        h * 0.5,
        w * 0.9
      );
      if (isDark) {
        bg.addColorStop(0, '#141310');
        bg.addColorStop(0.45, '#0B0C0F');
        bg.addColorStop(1, '#050608');
      } else {
        bg.addColorStop(0, '#FBF9F4');
        bg.addColorStop(0.55, '#F0ECE2');
        bg.addColorStop(1, '#E4DEC9');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Volumetric champagne-gold & emerald light rays
      const pxShift = (pointerRef.current.x - 0.5) * 38 * dpr;
      const pyShift = (pointerRef.current.y - 0.5) * 28 * dpr;
      const vx = w * 0.31 + pxShift * 0.5;
      const vy = h * 0.5 + pyShift * 0.5;

      const goldOrb = ctx.createRadialGradient(vx, vy, 0, vx, vy, Math.min(w, h) * 0.55);
      goldOrb.addColorStop(
        0,
        isDark ? 'rgba(212, 168, 83, 0.16)' : 'rgba(180, 128, 36, 0.15)'
      );
      goldOrb.addColorStop(
        0.55,
        isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(5, 150, 105, 0.06)'
      );
      goldOrb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = goldOrb;
      ctx.fillRect(0, 0, w, h);

      // Precision architectural radial vectors
      ctx.strokeStyle = isDark
        ? 'rgba(212, 168, 83, 0.08)'
        : 'rgba(146, 108, 42, 0.09)';
      ctx.lineWidth = 1 * dpr;
      const rayCount = 14;
      for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2 + Math.sin(t * 0.1) * 0.02;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx + Math.cos(angle) * w, vy + Math.sin(angle) * w);
        ctx.stroke();
      }

      // Concentric depth sonar rings
      for (let r = 0; r < 4; r++) {
        const progress = (t * 0.14 + r / 4) % 1;
        const radius = Math.pow(progress, 1.45) * Math.max(w, h) * 0.58;
        const alpha = (1 - progress) * (isDark ? 0.17 : 0.15);
        ctx.strokeStyle = isDark
          ? `rgba(212, 168, 83, ${alpha})`
          : `rgba(180, 128, 36, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(vx, vy, radius, radius * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Drifting ambient dust
      dust.forEach((p) => {
        const py = ((p.y + t * p.speed * 100) % 100) / 100;
        const px = p.x / 100;
        ctx.fillStyle = isDark
          ? 'rgba(212, 168, 83, 0.28)'
          : 'rgba(120, 90, 40, 0.2)';
        ctx.beginPath();
        ctx.arc(px * w, py * h, p.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3D Sculpted Biometric Face Mesh
      const meshCenterX = w < 900 * dpr ? w * 0.5 : w * 0.3;
      const meshCenterY = h * 0.5;
      const scale = Math.min(w, h) * 0.24;

      const rotY = Math.sin(t * 0.45) * 0.44 + (pointerRef.current.x - 0.5) * 0.35;
      const rotX = Math.cos(t * 0.32) * 0.11 + (pointerRef.current.y - 0.5) * 0.2;

      const projected = nodes.map((n) => {
        const x1 = n.x * Math.cos(rotY) - n.z * Math.sin(rotY);
        const z1 = n.x * Math.sin(rotY) + n.z * Math.cos(rotY);
        const y2 = n.y * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = n.y * Math.sin(rotX) + z1 * Math.cos(rotX);
        const perspective = 2.6 / (2.6 - z2);
        return {
          sx: meshCenterX + x1 * scale * perspective,
          sy: meshCenterY + y2 * scale * perspective,
          z: z2,
          landmark: n.landmark,
        };
      });

      ctx.lineWidth = 0.85 * dpr;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].sx - projected[j].sx;
          const dy = projected[i].sy - projected[j].sy;
          const dist = Math.hypot(dx, dy);
          if (dist < scale * 0.34) {
            const alpha = (1 - dist / (scale * 0.34)) * (isDark ? 0.32 : 0.26);
            ctx.strokeStyle = isDark
              ? `rgba(212, 168, 83, ${alpha})`
              : `rgba(146, 108, 42, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(projected[i].sx, projected[i].sy);
            ctx.lineTo(projected[j].sx, projected[j].sy);
            ctx.stroke();
          }
        }
      }

      projected.forEach((pt) => {
        if (pt.landmark) {
          ctx.fillStyle = '#10B981';
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 4.2 * dpr, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
          ctx.lineWidth = 1.5 * dpr;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, (8 + Math.sin(t * 4) * 2) * dpr, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = isDark
            ? 'rgba(234, 198, 122, 0.62)'
            : 'rgba(146, 108, 42, 0.5)';
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 1.8 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Gold laser sweep
      const sweepNorm = (Math.sin(t * 1.05) + 1) / 2;
      const sweepY = meshCenterY - scale * 1.15 + sweepNorm * scale * 2.3;
      const sweepGrad = ctx.createLinearGradient(0, sweepY - 22 * dpr, 0, sweepY + 4 * dpr);
      sweepGrad.addColorStop(0, 'rgba(212, 168, 83, 0)');
      sweepGrad.addColorStop(1, isDark ? 'rgba(212, 168, 83, 0.36)' : 'rgba(180, 128, 36, 0.26)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(meshCenterX - scale * 1.05, sweepY - 22 * dpr, scale * 2.1, 24 * dpr);

      // Emerald corner brackets
      const frameW = scale * 1.95;
      const frameH = scale * 2.35;
      const fx = meshCenterX - frameW / 2;
      const fy = meshCenterY - frameH / 2;
      const corner = 22 * dpr;
      ctx.strokeStyle = isDark ? 'rgba(16, 185, 129, 0.78)' : 'rgba(5, 150, 105, 0.8)';
      ctx.lineWidth = 2 * dpr;

      const drawBracket = (bx: number, by: number, dx: number, dy: number) => {
        ctx.beginPath();
        ctx.moveTo(bx + dx * corner, by);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx, by + dy * corner);
        ctx.stroke();
      };
      drawBracket(fx, fy, 1, 1);
      drawBracket(fx + frameW, fy, -1, 1);
      drawBracket(fx, fy + frameH, 1, -1);
      drawBracket(fx + frameW, fy + frameH, -1, -1);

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
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
};
