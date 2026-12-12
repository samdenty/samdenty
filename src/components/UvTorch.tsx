'use client';

import type { Torch } from './reflections';
import { useEffect, useRef, useState } from 'react';

/*
 * Dark-mode "UV torch": the cursor is a blacklight that reveals dust, specks and
 * scratches on the background, glowing orange.
 *
 * - The dust texture is generated procedurally (white specks on black) once.
 * - Two full-viewport copies sit inside a 480px window that follows the pointer;
 *   the window's content is counter-translated so the dust stays put on screen
 *   while the radial mask moves over it.
 * - Without hover (phones/tablets) it runs on autopilot, sweeping edge to edge;
 *   a touch drags it and it picks up again from there.
 * - SVG colour matrices map luminance → alpha and tint it orange; a blurred copy
 *   adds bloom.
 */

const TEX_W = 1800;
const TEX_H = 1100;
const RADIUS = 240;

function rand(seed: number) {
  // mulberry32 — stable texture between reloads
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDust(): Promise<string> {
  const c = document.createElement('canvas');
  c.width = TEX_W;
  c.height = TEX_H;
  const ctx = c.getContext('2d')!;
  const r = rand(1121);

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Clustered density so dust gathers in smudges rather than spreading evenly.
  const clusters = Array.from({ length: 14 }, () => ({
    x: r() * TEX_W,
    y: r() * TEX_H,
    s: 90 + r() * 260,
    w: 0.4 + r() * 0.9,
  }));
  const density = (x: number, y: number) => {
    let d = 0.12;
    for (const k of clusters) {
      const dx = x - k.x;
      const dy = y - k.y;
      d += k.w * Math.exp(-(dx * dx + dy * dy) / (2 * k.s * k.s));
    }
    return Math.min(1, d);
  };
  const sample = () => {
    for (;;) {
      const x = r() * TEX_W;
      const y = r() * TEX_H;
      if (r() < density(x, y)) return [x, y] as const;
    }
  };

  // Faint haze under the clusters (feeds the bloom layer).
  for (const k of clusters) {
    const g = ctx.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.s * 1.4);
    g.addColorStop(0, `rgba(255,255,255,${0.1 + k.w * 0.12})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(k.x - k.s * 1.5, k.y - k.s * 1.5, k.s * 3, k.s * 3);
  }

  // Fine specks
  for (let i = 0; i < 14000; i++) {
    const [x, y] = sample();
    const rad = 0.35 + Math.pow(r(), 3) * 1.6;
    ctx.fillStyle = `rgba(255,255,255,${0.45 + r() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Irregular splats
  for (let i = 0; i < 380; i++) {
    const [x, y] = sample();
    const base = 1.5 + Math.pow(r(), 2) * 4.5;
    ctx.fillStyle = `rgba(255,255,255,${0.6 + r() * 0.4})`;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.arc(x + (r() - 0.5) * base * 1.4, y + (r() - 0.5) * base * 1.4, base * (0.4 + r() * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hairline scratches, mostly long and near-vertical/diagonal.
  ctx.lineCap = 'round';
  for (let i = 0; i < 170; i++) {
    const [x, y] = sample();
    const ang = -Math.PI / 2 + (r() - 0.5) * 1.6;
    const len = 30 + Math.pow(r(), 1.5) * 220;
    const bend = (r() - 0.5) * len * 0.25;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`;
    ctx.lineWidth = 0.5 + r() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + ex) / 2 + bend, (y + ey) / 2 - bend, ex, ey);
    ctx.stroke();
  }

  return new Promise((resolve) => {
    c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : c.toDataURL()), 'image/png');
  });
}

export default function UvTorch({ torch }: { torch: React.RefObject<Torch> }) {
  const glowRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [tex, setTex] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    generateDust().then((u) => {
      if (cancelled) return URL.revokeObjectURL(u);
      url = u;
      setTex(u);
    });
    return () => {
      cancelled = true;
      if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    if (!tex) return;
    const hasHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glow = glowRef.current!;
    const light = torch.current;
    const inner = innerRef.current!;

    const target = { x: -9999, y: -9999 };
    const pos = { x: -9999, y: -9999 };
    let opacity = 0;
    let visible = false;
    let raf = 0;
    let last = performance.now();

    /*
     * Autopilot for devices without hover: a searchlight that sweeps from one
     * screen edge to another along a curved path, easing out of each edge, lingering
     * a beat, then crossing again. A touch drags it; it resumes from there.
     */
    let lastTouch = -Infinity;
    type Sweep = {
      from: [number, number];
      ctrl: [number, number];
      to: [number, number];
      edge: number;
      start: number;
      duration: number;
      hold: number;
    };
    let sweep: Sweep | null = null;

    const edgePoint = (edge: number): [number, number] => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const t = 0.12 + Math.random() * 0.76;
      // Sit just past the edge so the glow grazes it, half in frame.
      const out = 0.06;
      switch (edge) {
        case 0:
          return [-w * out, t * h];
        case 1:
          return [t * w, -h * out * 0.5];
        case 2:
          return [w * (1 + out), t * h];
        default:
          return [t * w, h * (1 + out * 0.5)];
      }
    };

    const nextSweep = (now: number, from: [number, number], fromEdge: number): Sweep => {
      // Mostly cross to the opposite edge; sometimes cut a corner to a neighbour.
      const edge =
        Math.random() < 0.6 ? (fromEdge + 2) % 4 : (fromEdge + (Math.random() < 0.5 ? 1 : 3)) % 4;
      const to = edgePoint(edge);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctrl: [number, number] = [
        w * (0.15 + Math.random() * 0.7),
        h * (0.15 + Math.random() * 0.7),
      ];
      const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const speed = reduceMotion ? 0.33 : 1;
      return {
        from,
        ctrl,
        to,
        edge,
        start: now,
        duration: ((2600 + dist * 3.2) * (0.85 + Math.random() * 0.3)) / speed,
        hold: (500 + Math.random() * 900) / speed,
      };
    };

    const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;

    const autopilot = (now: number) => {
      if (!sweep) {
        const edge = Math.floor(Math.random() * 4);
        const from = pos.x < -9000 ? edgePoint(edge) : ([pos.x, pos.y] as [number, number]);
        if (pos.x < -9000) {
          pos.x = from[0];
          pos.y = from[1];
        }
        sweep = nextSweep(now, from, edge);
      }
      const p = (now - sweep.start) / sweep.duration;
      if (p >= 1 + sweep.hold / sweep.duration) {
        sweep = nextSweep(now, sweep.to, sweep.edge);
      }
      const t = easeInOutSine(Math.min(1, Math.max(0, (now - sweep.start) / sweep.duration)));
      const u = 1 - t;
      target.x = u * u * sweep.from[0] + 2 * u * t * sweep.ctrl[0] + t * t * sweep.to[0];
      target.y = u * u * sweep.from[1] + 2 * u * t * sweep.ctrl[1] + t * t * sweep.to[1];
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        lastTouch = performance.now();
        sweep = null;
      } else if (!hasHover) {
        return;
      }
      if (pos.x < -9000) {
        pos.x = e.clientX;
        pos.y = e.clientY;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      visible = true;
    };
    const onLeave = () => {
      if (hasHover) visible = false;
    };

    if (!hasHover) visible = true;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const touching = now - lastTouch < 2200;
      if (!hasHover && !touching) autopilot(now);

      // Snappy when following a finger/cursor, silky when on autopilot.
      const follow = hasHover || touching ? 14 : 5;
      const k = 1 - Math.exp(-dt * follow);
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;

      // Autopilot breathes a little so it reads as a living light, not a sprite.
      const breathe = hasHover ? 1 : 0.82 + 0.18 * Math.sin(now / 900);
      opacity += ((visible ? breathe : 0) - opacity) * (1 - Math.exp(-dt * 6));

      light.x = pos.x;
      light.y = pos.y;
      light.opacity = opacity;

      const gx = pos.x - RADIUS;
      const gy = pos.y - RADIUS;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      glow.style.opacity = opacity.toFixed(3);
      inner.style.transform = `translate3d(${-gx}px, ${-gy}px, 0)`;
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      light.opacity = 0;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [tex, torch]);

  if (!tex) return null;

  const layer = {
    position: 'absolute' as const,
    inset: 0,
    backgroundImage: `url(${tex})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };

  return (
    <div className="uv-torch pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      <svg className="absolute h-0 w-0 overflow-hidden" focusable="false">
        {/* luminance → alpha, tinted to the site's orange accent */}
        <filter id="uv-lines" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0.32 0 0 0.42  0.16 0 0 0 0.2  3.6 3.6 3.6 0 -2.1"
          />
        </filter>
        <filter id="uv-bloom" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.95  0 0.28 0 0 0.34  0.12 0 0 0 0.14  4 4 4 0 -2.4"
          />
        </filter>
      </svg>
      <div
        ref={glowRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{
          width: RADIUS * 2,
          height: RADIUS * 2,
          opacity: 0,
          transform: 'translate3d(-9999px,-9999px,0)',
          maskImage: `radial-gradient(${RADIUS}px, #000 0, rgba(0,0,0,0.6) 40%, rgba(0,0,0,0.18) 70%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(${RADIUS}px, #000 0, rgba(0,0,0,0.6) 40%, rgba(0,0,0,0.18) 70%, transparent 100%)`,
        }}
      >
        <div
          ref={innerRef}
          className="absolute left-0 top-0 h-screen w-screen will-change-transform"
        >
          {/* faint light pool so the torch reads even over empty patches */}
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(255, 120, 60, 0.05)' }}
          />
          <div style={{ ...layer, filter: 'url(#uv-bloom) blur(6px)' }} />
          <div style={{ ...layer, filter: 'url(#uv-lines) saturate(1.2)' }} />
        </div>
      </div>
    </div>
  );
}
