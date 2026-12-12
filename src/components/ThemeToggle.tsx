'use client';

import { useId, useRef } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { setTheme, useTheme } from '../theme';
import { revealTheme } from './themeWave';
import styles from './ThemeToggle.module.css';

const rays = 'M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4.22 4.22l1.42 1.42 M18.36 18.36l1.42 1.42 M4.22 19.78l1.42-1.42 M18.36 5.64l1.42-1.42';

export default function ThemeToggle() {
  const theme = useTheme();
  const mask = useId();
  const busy = useRef(false);
  // One reversible timeline, from the crescent through totality to the sun.
  const phase = useMotionValue(theme === 'dark' ? 0 : 1);
  const x = useTransform(phase, [0, 0.4, 0.6, 1], [34, 17, 17, 0]);
  const sunHint = useTransform(phase, [0, 0.23], [0.72, 0]);
  const moonHint = useTransform(phase, [0.77, 1], [0, 0.72]);
  const shadowX = useTransform(phase, [0.16, 0.4], [6, 0]);
  const shadowY = useTransform(phase, [0.16, 0.4], [-6, 0]);
  const moon = useTransform(phase, [0.35, 0.44], [1, 0]);
  const eclipse = useTransform(phase, [0.2, 0.4, 0.6, 0.76], [0, 1, 1, 0]);
  const sun = useTransform(phase, [0.57, 0.74], [0, 1]);
  const radius = useTransform(phase, [0.58, 0.8], [8, 5]);
  const flare = useTransform(phase, [0.28, 0.52, 0.68, 0.95], [0, 0.38, 1, 0]);

  async function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    if (busy.current) return;
    const dark = theme === 'dark';
    const next = dark ? 'light' : 'dark';
    const target = dark ? 1 : 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      phase.set(target);
      setTheme(next);
      return;
    }

    busy.current = true;
    try {
      await Promise.all([
        revealTheme(next, event.currentTarget),
        animate(phase, [phase.get(), 0.5, target], {
          duration: 0.92,
          times: [0, 0.48, 1],
          ease: ['easeOut', 'easeInOut'],
        }),
      ]);
    } finally {
      busy.current = false;
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={theme === 'dark'}
      onClick={toggle}
      className={styles.track}
    >
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <motion.g style={{ opacity: sunHint }}>
          <circle cx="12" cy="12" r="5" />
          <path d={rays} />
        </motion.g>
      </svg>
      <motion.svg aria-hidden width="16" height="16" viewBox="0 0 24 24" style={{ opacity: moonHint }}>
        <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </motion.svg>
      <motion.span aria-hidden className={styles.lens} style={{ x }}>
        <motion.span className={styles.flare} style={{ opacity: flare }} />
        <svg width="20" height="20" viewBox="0 0 24 24">
          <mask id={mask}>
            <circle cx="12" cy="12" r="9" fill="white" />
            <motion.circle cx="12" cy="12" r="8.5" fill="black" style={{ x: shadowX, y: shadowY }} />
          </mask>
          <motion.circle style={{ opacity: moon }} cx="12" cy="12" r="8.5" mask={`url(#${mask})`} fill="#fffdf7" />
          <motion.circle cx="12" cy="12" r={radius} fill="#302822" style={{ opacity: sun }} />
          <motion.circle className={styles.eclipse} cx="12" cy="12" r="8" style={{ opacity: eclipse }} />
          <motion.path d={rays} stroke="#302822" strokeWidth="2" strokeLinecap="round" style={{ opacity: sun }} />
        </svg>
      </motion.span>
    </button>
  );
}
