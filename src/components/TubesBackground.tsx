'use client';

import { useEffect, useRef } from 'react';
import { getTheme } from '../theme';

type Orb = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
};

export default function TubesBackground({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused) return;
    const compact = matchMedia('(max-width: 1023px), (pointer: coarse), (prefers-reduced-motion: reduce)');
    let frame = 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const resize = () => {
      if (compact.matches) {
        canvas.width = canvas.height = 0;
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize);

    const palettes = {
      dark: {
        base: '#0a0a0a',
        glowFrom: 'rgba(30, 22, 18, 0.9)',
        glowTo: 'rgba(10, 10, 10, 1)',
        blend: 'lighter' as GlobalCompositeOperation,
        orbs: [
          'rgba(217, 119, 87, 0.22)',
          'rgba(120, 90, 70, 0.18)',
          'rgba(217, 119, 87, 0.10)',
          'rgba(90, 70, 60, 0.16)',
        ],
        grid: 'rgba(255, 255, 255, 0.025)',
        vignette: 'rgba(0,0,0,0.65)',
        grain: '#fff',
        fade: 'rgba(0,0,0,0)',
      },
      light: {
        base: '#f3f0eb',
        glowFrom: 'rgba(255, 248, 240, 0.95)',
        glowTo: 'rgba(240, 236, 230, 1)',
        blend: 'source-over' as GlobalCompositeOperation,
        orbs: [
          'rgba(232, 140, 100, 0.20)',
          'rgba(214, 180, 150, 0.22)',
          'rgba(240, 160, 120, 0.12)',
          'rgba(200, 175, 155, 0.18)',
        ],
        grid: 'rgba(40, 25, 15, 0.045)',
        vignette: 'rgba(205, 192, 178, 0.45)',
        grain: '#5a4636',
        fade: 'rgba(255,240,230,0)',
      },
    };

    const orbs: Orb[] = [
      { x: 0.22, y: 0.35, vx: 0.00005, vy: 0.00007, r: 520, color: 'rgba(217, 119, 87, 0.22)' },
      { x: 0.78, y: 0.62, vx: -0.00006, vy: 0.00004, r: 600, color: 'rgba(120, 90, 70, 0.18)' },
      { x: 0.55, y: 0.15, vx: 0.00004, vy: -0.00003, r: 480, color: 'rgba(217, 119, 87, 0.10)' },
      { x: 0.15, y: 0.85, vx: -0.00003, vy: -0.00005, r: 560, color: 'rgba(90, 70, 60, 0.16)' },
    ];

    const mouse = { x: 0.5, y: 0.5, active: false };
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX / window.innerWidth;
      mouse.y = e.clientY / window.innerHeight;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseleave', onLeave);

    let t = 0;
    let drawCount = 0;
    let previous = 0;
    const render = (now: number) => {
      if (compact.matches) return;
      frame = requestAnimationFrame(render);
      if (now - previous < 1000 / 24) return;
      const step = Math.min(4, (now - previous) * 0.06);
      previous = now;
      t += step;
      const pal = palettes[getTheme()];

      // Base
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, width, height);

      // Soft vignette gradient behind orbs
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.4,
        0,
        width * 0.5,
        height * 0.4,
        Math.max(width, height) * 0.8
      );
      bg.addColorStop(0, pal.glowFrom);
      bg.addColorStop(1, pal.glowTo);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Orbs — additive blend
      ctx.globalCompositeOperation = pal.blend;
      for (const [i, orb] of orbs.entries()) {
        // Float
        orb.x += step * (orb.vx + Math.sin(t * 0.001 + orb.r) * 0.00004);
        orb.y += step * (orb.vy + Math.cos(t * 0.0012 + orb.r) * 0.00004);

        // Gentle mouse parallax
        let px = orb.x;
        let py = orb.y;
        if (mouse.active) {
          px += (mouse.x - 0.5) * 0.04;
          py += (mouse.y - 0.5) * 0.04;
        }

        // Wrap
        if (orb.x < -0.2) orb.x = 1.2;
        if (orb.x > 1.2) orb.x = -0.2;
        if (orb.y < -0.2) orb.y = 1.2;
        if (orb.y > 1.2) orb.y = -0.2;

        const cx = px * width;
        const cy = py * height;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, orb.r);
        grad.addColorStop(0, pal.orbs[i] ?? orb.color);
        grad.addColorStop(1, pal.fade);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'source-over';

      // Grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      const gridSize = 48;
      const offset = (t * 0.15) % gridSize;
      ctx.beginPath();
      for (let x = -offset; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = -offset; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Vignette on top
      const vignette = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.3,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.75
      );
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, pal.vignette);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // Film grain
      if (++drawCount % 2 === 0) {
        const grainAlpha = 0.025;
        ctx.save();
        ctx.globalAlpha = grainAlpha;
        const grainCount = Math.floor((width * height) / 6000);
        ctx.fillStyle = pal.grain;
        for (let i = 0; i < grainCount; i++) {
          const gx = Math.random() * width;
          const gy = Math.random() * height;
          ctx.fillRect(gx, gy, 1, 1);
        }
        ctx.restore();
      }
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      resize();
      if (!compact.matches) frame = requestAnimationFrame(render);
    };
    restart();
    compact.addEventListener('change', restart);

    return () => {
      compact.removeEventListener('change', restart);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, [paused]);

  return (
    <canvas
      className="ambient-canvas"
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        backgroundColor: 'rgb(var(--canvas))',
      }}
    />
  );
}
