import { flushSync } from 'react-dom';
import { setTheme, type Theme } from '../theme';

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
const SWELL = 30; // px — max wobble amplitude
const EDGE = 16; // px — band thickness

const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

type WaveGeom = { cx: number; cy: number; maxR: number; points: number };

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
  for (let i = 0; i < g.points; i++) {
    const th = (i / g.points) * Math.PI * 2;
    const rr = Math.max(0, r + a * wobble(th, t) + offset);
    pts.push([g.cx + Math.cos(th) * rr, g.cy + Math.sin(th) * rr]);
  }
  return pts;
}

function clipKeyframes(g: WaveGeom): Keyframe[] {
  const frames: Keyframe[] = [];
  const steps = g.points / 2;
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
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

export async function revealTheme(next: Theme, origin: HTMLElement) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!document.startViewTransition || !ctx) {
    setTheme(next);
    return;
  }

  const rect = origin.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + SWELL + 40;
  const compact = matchMedia('(pointer: coarse), (max-width: 1023px)').matches;
  const geometry = { cx, cy, maxR, points: compact ? 72 : 144 };
  const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1 : 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  canvas.className = 'theme-wave-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const root = document.documentElement;
  root.classList.add('theme-changing');
  let frame = 0;
  let wave: Animation | undefined;
  try {
    const transition = document.startViewTransition(() => flushSync(() => setTheme(next)));
    await transition.ready;
    wave = root.animate(clipKeyframes(geometry), {
      duration: DURATION,
      fill: 'both',
      pseudoElement: '::view-transition-new(root)',
    });
    const tick = () => {
      const t = Math.min(1, Number(wave?.currentTime ?? 0) / DURATION);
      drawWave(ctx, t, geometry, w, h, next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    tick();
    await transition.finished;
  } catch {
    // The browser can skip a transition when the viewport changes.
    if (root.dataset.theme !== next) setTheme(next);
  } finally {
    cancelAnimationFrame(frame);
    wave?.cancel();
    canvas.remove();
    root.classList.remove('theme-changing');
  }
}
