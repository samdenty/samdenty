'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { jobs } from './jobs';
import LightTrails from './LightTrails';
import styles from './MacScreen.module.css';

export const SCREEN_PX_W = 1280;
export const SCREEN_PX_H = 800;

// Reuse a noise tile so switching projects never reads the full wallpaper back from the GPU.
let grainTile: HTMLCanvasElement | undefined;
function getGrainTile() {
  if (grainTile) return grainTile;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d')!;
  const grain = ctx.createImageData(tile.width, tile.height);
  for (let i = 0; i < grain.data.length; i += 4) {
    const noise = Math.random() - 0.5;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = noise > 0 ? 255 : 0;
    grain.data[i + 3] = Math.abs(noise) * 24;
  }
  ctx.putImageData(grain, 0, 0);
  grainTile = tile;
  return tile;
}

// Paint once per selection. Three.js moves the entire display with the lid.
function paintSky(canvas: HTMLCanvasElement, scene: (typeof jobs)[number]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const [night, dusk, glow, sun] = scene.sky;
  let seed = 8941 + scene.landscape;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const horizon = 505;
  const center = 640 + 160 * Math.sin(scene.landscape * 2.5);
  ctx.save();
  ctx.translate(center, horizon);
  ctx.scale(2.4, 1);
  const sky = ctx.createRadialGradient(0, 0, 0, 0, 0, 490);
  sky.addColorStop(0, '#fff');
  sky.addColorStop(.08, sun);
  sky.addColorStop(.24, glow);
  sky.addColorStop(.56, dusk);
  sky.addColorStop(1, night);
  ctx.fillStyle = sky;
  ctx.fillRect(-width, -height, width * 2, height * 2);
  ctx.restore();

  ctx.fillStyle = '#fff';
  for (let i = 0; i < 1450; i++) {
    const x = random() * width;
    const y = random() * 420;
    const r = 0.3 + random() ** 6 * 1.8;
    ctx.globalAlpha = (1 - y / 420) * random();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.9) {
      ctx.fillRect(x - 6, y, 12, 1);
      ctx.fillRect(x, y - 6, 1, 12);
    }
  }
  ctx.globalAlpha = 1;

  // Layer increasingly dark ridgelines with different scales of rocky detail.
  for (let layer = 0; layer < 9; layer++) {
    const base = 518 + layer * 35;
    const phase = random() * 10;
    const slope = 0.16 + random() * .16;
    ctx.beginPath();
    ctx.moveTo(0, height);
    let roughness = 0;
    for (let x = 0; x <= width; x++) {
      const distance = Math.abs(x - center);
      roughness = roughness * .96 + (random() - .5) * 3;
      const ridge = 32 * Math.sin(x / 113 + phase) + 17 * Math.cos(x / 48 + phase)
        + 7 * Math.sin(x / 14 + phase) + roughness;
      ctx.lineTo(x, base - distance * slope + ridge * Math.min(1, .2 + distance / 430));
    }
    ctx.lineTo(width, height);
    const shade = ctx.createLinearGradient(0, base - 160, 0, base + 50);
    shade.addColorStop(0, night);
    shade.addColorStop(1, layer < 5 ? dusk : '#05050a');
    ctx.fillStyle = shade;
    ctx.globalAlpha = Math.min(1, .32 + layer * .105);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const grain = ctx.createPattern(getGrainTile(), 'repeat');
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, width, height);
  }
}

const westportTime = new Intl.DateTimeFormat('en-IE', {
  timeZone: 'Europe/Dublin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const westportDate = new Intl.DateTimeFormat('en-IE', {
  timeZone: 'Europe/Dublin', weekday: 'long', month: 'long', day: 'numeric',
});

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), 60000 - Date.now() % 60000);
    return () => clearTimeout(timer);
  }, [now]);
  return (
    <div className={styles.clock}>
      <span>{westportDate.format(now)}</span>
      <time>{westportTime.format(now)}</time>
    </div>
  );
}

function Contributions() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={styles.activity} data-loaded={loaded}>
      <Image
        unoptimized
        loading="eager"
        src="https://gh-heat.anishroy.com/api/samdenty/svg?darkMode=true&transparent=true"
        alt="GitHub contributions for samdenty"
        width={735}
        height={146}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(false)}
      />
    </div>
  );
}

export default function MacScreen({ index, onPaint }: {
  index?: number;
  onPaint: (canvas: HTMLCanvasElement) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const job = index === undefined ? null : jobs[index];
  const scene = job ?? jobs.find((entry) => entry.landscape === 0) ?? jobs[0];
  useLayoutEffect(() => {
    if (!canvas.current) return;
    paintSky(canvas.current, scene);
    onPaint(canvas.current);
  }, [scene, onPaint]);

  return (
    <div className={styles.screen} aria-hidden>
      <canvas ref={canvas} width={SCREEN_PX_W} height={SCREEN_PX_H} />

      {job ? (
        <div key={index} className={styles.title} style={{ fontSize: Math.min(154, 1980 / job.company.length) }}>
          {job.company === 'Vercel' && <span className={styles.mark} />}
          {job.company}
        </div>
      ) : (
        <>
          <Clock />
          <Contributions />
        </>
      )}
      <div className={styles.footer}>
        <span>{job ? 'Sam Denty' : 'GitHub / @samdenty'}</span>
        <span className={styles.rule} />
        <span>{job ? (job.project === job.company ? job.role : job.project) : 'Westport, Ireland'}</span>
      </div>
      <div className={styles.reflection}><LightTrails /></div>
      <div className={styles.glint} />
      <div className={styles.notch} />
    </div>
  );
}
