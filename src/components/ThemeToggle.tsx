'use client';

import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { setTheme, useTheme, type Theme } from '../theme';

/*
 * Light/dark toggle that reveals the next theme through a distortion wave.
 *
 * - View Transitions snapshot the old theme; the live new theme is clipped to a
 *   wobbling ring that leaves the clicked button.
 * - A canvas (promoted to its own view-transition layer so it sits above both
 *   snapshots) paints the wave front: a chromatic, swelling band that is the seam
 *   between light and dark, a short "pull" toward the button before it leaves,
 *   and colour that lingers on the screen edges as the wave passes them.
 */

const DURATION = 1250;
const PULL = 0.12; // fraction of the timeline spent pulling toward the button
const POINTS = 144;
const KEYFRAMES = 72;
const SWELL = 30; // px — max wobble amplitude
const EDGE = 16; // px — band thickness

const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

type WaveGeom = { cx: number; cy: number; maxR: number };

function radiusAt(t: number, g: WaveGeom) {
  if (t <= PULL) return 0;
  return easeInOutCubic((t - PULL) / (1 - PULL)) * g.maxR;
}

function swellAt(t: number) {
  if (t <= PULL) return 0;
  const u = (t - PULL) / (1 - PULL);
  return SWELL * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.8) + 4 * (1 - u);
}

/** Radial wobble of the wave front at angle θ. Shared by clip-path and canvas. */
function wobble(theta: number, t: number) {
  return (
    0.55 * Math.sin(5 * theta + t * 9) +
    0.3 * Math.sin(9 * theta - t * 13 + 1.7) +
    0.15 * Math.sin(17 * theta + t * 21 + 0.4)
  );
}

function frontPoints(t: number, g: WaveGeom, offset = 0) {
  const r = radiusAt(t, g);
  const a = swellAt(t) * Math.min(1, r / 120);
  const pts: [number, number][] = [];
  for (let i = 0; i < POINTS; i++) {
    const th = (i / POINTS) * Math.PI * 2;
    const rr = Math.max(0, r + a * wobble(th, t) + offset);
    pts.push([g.cx + Math.cos(th) * rr, g.cy + Math.sin(th) * rr]);
  }
  return pts;
}

function clipKeyframes(g: WaveGeom): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let k = 0; k <= KEYFRAMES; k++) {
    const t = k / KEYFRAMES;
    const pts = frontPoints(t, g);
    frames.push({
      clipPath: `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`,
      offset: t,
    });
  }
  return frames;
}

function drawWave(
  ctx: CanvasRenderingContext2D,
  t: number,
  g: WaveGeom,
  w: number,
  h: number,
  to: Theme
) {
  ctx.clearRect(0, 0, w, h);
  if (t >= 1) return;

  const onLight = to === 'light';
  ctx.save();
  ctx.lineJoin = 'round';

  // Pull: a ring that collapses into the button before the wave leaves it.
  if (t < PULL + 0.04) {
    const p = Math.min(1, t / PULL);
    const r = (1 - easeInOutCubic(p)) * 46 + 6;
    ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, t / (PULL + 0.04)));
    ctx.strokeStyle = 'rgb(217,119,87)';
    ctx.lineWidth = 2 + 4 * p;
    ctx.shadowColor = 'rgba(255,120,80,0.9)';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  const r = radiusAt(t, g);
  if (r > 0) {
    const u = (t - PULL) / (1 - PULL);
    const fade = u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1;
    const thick = EDGE * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, u * 1.1)));

    const path = (offset: number) => {
      const pts = frontPoints(t, g, offset);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    };

    // Soft halo
    ctx.globalAlpha = 0.55 * fade;
    ctx.shadowBlur = 40;
    ctx.shadowColor = 'rgba(217,119,87,0.9)';
    ctx.strokeStyle = 'rgba(217,119,87,0.35)';
    ctx.lineWidth = thick * 2.4;
    path(0);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Chromatic band — outside edge warm, inside edge cool, like a lens fringe.
    const layers: [number, string, number][] = [
      [thick * 0.55, onLight ? 'rgba(255,72,120,0.85)' : 'rgba(255,90,130,0.9)', thick * 0.7],
      [0, 'rgba(255,150,90,0.95)', thick * 0.8],
      [-thick * 0.55, onLight ? 'rgba(90,150,255,0.8)' : 'rgba(110,180,255,0.85)', thick * 0.6],
    ];
    for (const [off, color, lw] of layers) {
      ctx.globalAlpha = fade;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      path(off);
      ctx.stroke();
    }

    // Hot core line
    ctx.globalAlpha = 0.9 * fade;
    ctx.strokeStyle = 'rgba(255,240,225,1)';
    ctx.lineWidth = 1.25;
    path(-thick * 0.1);
    ctx.stroke();

    // Colour left on the screen edges once the wave has swept past them.
    const reach = Math.min(
      1,
      Math.max(0, (r - Math.min(g.cx, w - g.cx, g.cy, h - g.cy)) / (g.maxR * 0.6))
    );
    const linger = reach * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
    if (linger > 0) {
      ctx.globalAlpha = 0.5 * linger;
      ctx.shadowBlur = 0;
      const edge = 70;
      const grads: [number, number, number, number, number, number, number, number][] = [
        [0, 0, edge, 0, 0, 0, edge, h],
        [w, 0, w - edge, 0, w - edge, 0, edge, h],
        [0, 0, 0, edge, 0, 0, w, edge],
        [0, h, 0, h - edge, 0, h - edge, w, edge],
      ];
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of grads) {
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, 'rgba(255,110,90,0.7)');
        gr.addColorStop(0.5, 'rgba(217,119,87,0.18)');
        gr.addColorStop(1, 'rgba(217,119,87,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }
  ctx.restore();
}

const SunIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export default function ThemeToggle() {
  const theme = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);

  const switchTo = async (next: Theme, origin: HTMLElement) => {
    if (next === theme || busy.current) return;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduce) {
      setTheme(next);
      return;
    }

    busy.current = true;
    const rect = origin.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const g: WaveGeom = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      maxR: 0,
    };
    g.maxR = Math.hypot(Math.max(g.cx, w - g.cx), Math.max(g.cy, h - g.cy)) + SWELL + 40;

    const canvas = canvasRef.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const root = document.documentElement;
    root.classList.add('theme-waving');
    let anim: Animation | null = null;

    const vt = doc.startViewTransition(() => {
      flushSync(() => setTheme(next));
    });

    try {
      await vt.ready;
      const wave = root.animate(clipKeyframes(g), {
        duration: DURATION,
        easing: 'linear',
        fill: 'both',
        pseudoElement: '::view-transition-new(root)',
      });
      anim = wave;
      await new Promise<void>((resolve) => {
        const tick = () => {
          const ct = Number(wave.currentTime ?? 0);
          const t = Math.min(1, ct / DURATION);
          drawWave(ctx, t, g, w, h, next);
          if (t < 1 && wave.playState !== 'finished') requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      await vt.finished;
    } catch {
      /* transition skipped — theme is already applied */
    } finally {
      anim?.cancel(); // fill:'both' would otherwise keep it attached to <html>
      ctx.clearRect(0, 0, w, h);
      root.classList.remove('theme-waving');
      busy.current = false;
    }
  };

  const options: { id: Theme; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Light theme', icon: <SunIcon /> },
    { id: 'dark', label: 'Dark theme', icon: <MoonIcon /> },
  ];

  return (
    <>
      <div
        role="radiogroup"
        aria-label="Colour theme"
        className="flex items-center gap-0.5 rounded-full border border-line/10 bg-chip/60 p-0.5 backdrop-blur-[10px]"
      >
        {options.map((o) => {
          const active = theme === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={o.label}
              onClick={(e) => switchTo(active ? (o.id === 'dark' ? 'light' : 'dark') : o.id, e.currentTarget)}
              className={`inline-flex size-[26px] items-center justify-center rounded-full transition-[color,background-color] duration-200 outline-none focus-visible:ring-1 focus-visible:ring-line/50 ${
                active
                  ? 'bg-line/10 text-stone-50'
                  : 'text-stone-500 hover:text-stone-200'
              }`}
            >
              {o.icon}
            </button>
          );
        })}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="theme-wave-canvas pointer-events-none fixed inset-0 z-[100] h-screen w-screen"
      />
    </>
  );
}
