import React, { useEffect, useRef } from 'react';
import { drawNuraAuto } from '../game/engine/SpriteRenderer';

/**
 * Lightweight animated Canvas preview of the NURA Electric Auto-Rickshaw for the Start screen.
 */
export const NuraAutoPreview: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 180;
    const h = 132;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      // Subtle glowing road pedestal
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 18, 66, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Road lane preview dashes
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      const dashY = ((t * 50) % 24) - 12;
      ctx.fillRect(w / 2 - 2, h - 42 + dashY * 0.4, 4, 10);

      const tilt = Math.sin(t * 1.8) * 0.08;
      const bob = Math.sin(t * 8) * 1.3;

      drawNuraAuto(ctx, {
        x: w / 2 + Math.sin(t * 1.8) * 8,
        y: h - 22,
        scale: 1.32,
        tiltRad: tilt,
        bobOffset: bob,
        invulnTimer: 0,
        time: t,
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 180, height: 132, display: 'block' }}
      aria-label="NURA Electric Auto-Rickshaw Preview"
    />
  );
};
