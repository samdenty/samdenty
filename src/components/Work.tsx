import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Download, Plus } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { jobs } from './jobs';
import styles from './Work.module.css';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

function DownloadBadges({ href }: { href: string }) {
  const [counts, setCounts] = useState<{ week: number; month: number } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/npm-downloads', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then(setCounts)
      .catch(() => { /* Keep the npm link when the stats service is offline. */ });
    return () => controller.abort();
  }, []);

  return (
    <a className={styles.badges} href={href} target="_blank" rel="noopener noreferrer">
      {counts ? (['week', 'month'] as const).map((period) => (
        <span key={period} title={`${counts[period].toLocaleString('en')} npm downloads last ${period}`}>
          <Download size={12} aria-hidden />
          <strong>{compact.format(counts[period])}</strong> / {period}
        </span>
      )) : <span>npm downloads <ArrowUpRight size={12} /></span>}
    </a>
  );
}

export default function Work({ selected, onSelect }: {
  selected?: number;
  onSelect: (index: number | undefined) => void;
}) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLElement>(null);
  const interacted = useRef(false);
  const transition = { duration: reduce ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] as const };

  function revealSelection() {
    const container = panel.current;
    const active = container?.querySelector('article[data-active="true"]');
    if (!active || !container) return;
    const bounds = active.getBoundingClientRect();
    const viewport = container.getBoundingClientRect();
    const delta = bounds.top < viewport.top || bounds.height > viewport.height
      ? bounds.top - viewport.top
      : Math.max(0, bounds.bottom - viewport.bottom);
    if (delta) container.scrollBy({ top: delta, behavior: reduce ? 'instant' : 'smooth' });
  }

  return (
    <motion.section
      ref={panel}
      aria-label="Selected work"
      className="work-panel no-scrollbar fixed z-10 overflow-y-auto"
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...transition, delay: reduce ? 0 : 0.2 }}
      onAnimationComplete={revealSelection}
    >
      <div className="my-auto w-full">
        <h1 className="mb-6 text-[clamp(36px,4.4vw,70px)] font-medium leading-none tracking-[-.05em]">
          Selected <span className="hero-word !inline">work</span>
        </h1>
        {jobs.map((job, index) => {
          const active = selected === index;
          return (
            <article key={job.company} className={styles.row} data-active={active}
              style={{ '--glow': job.sky[2] } as React.CSSProperties}>
              <h2>
                <button
                  className={styles.trigger}
                  type="button"
                  aria-expanded={active}
                  aria-controls={`job-${index}`}
                  onClick={() => {
                    interacted.current = true;
                    onSelect(active ? undefined : index);
                  }}
                >
                  <span className={styles.logo}>{job.icon}</span>
                  <span className={styles.name}>{job.company}</span>
                  <span className={styles.period}>
                    {job.period}{job.current && <> — <span className={styles.now}>Now</span></>}
                  </span>
                  <motion.span className={styles.toggle} animate={{ rotate: active ? 45 : 0 }} transition={transition}>
                    <Plus size={16} aria-hidden />
                  </motion.span>
                </button>
              </h2>
              {job.project === 'use-stick-to-bottom' && <DownloadBadges href={job.href} />}
              <motion.div
                id={`job-${index}`}
                inert={!active}
                className="overflow-hidden"
                initial={false}
                animate={{ height: active ? 'auto' : 0, opacity: active ? 1 : 0 }}
                transition={transition}
                onAnimationComplete={() => {
                  if (active && interacted.current) revealSelection();
                }}
              >
                <div className={styles.details}>
                  <p className="mb-2 text-sm font-medium text-accent">{job.role}</p>
                  <p className="text-[15px] leading-relaxed text-stone-300">{job.summary}</p>
                  <a className={styles.link} href={job.href} target="_blank" rel="noopener noreferrer">
                    {job.project} <ArrowUpRight size={15} />
                  </a>
                </div>
              </motion.div>
            </article>
          );
        })}
        <a href="https://github.com/samdenty" className="mt-5 inline-flex items-center gap-2 text-sm text-stone-400 hover:text-accent">
          GitHub activity <ArrowUpRight size={14} />
        </a>
      </div>
    </motion.section>
  );
}
