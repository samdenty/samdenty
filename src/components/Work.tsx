import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { jobs } from './jobs';

export default function Work({ selected, onSelect }: {
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <motion.section
      aria-label="Selected work"
      className="work-panel no-scrollbar fixed z-10 overflow-y-auto"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.25 }}
    >
      <div className="my-auto w-full">
        <h1 className="mb-6 text-[clamp(36px,4.4vw,70px)] font-medium leading-none tracking-[-.05em]">
          Selected <span className="hero-word !inline">work</span>
        </h1>
        {jobs.map((job, index) => {
          const active = selected === index;
          return (
            <article key={job.company} className="border-t border-line/10">
              <h2>
                <button
                  className="work-row group flex w-full items-center gap-3 py-3 text-left"
                  type="button"
                  aria-expanded={active}
                  aria-disabled={active}
                  aria-controls={`job-${index}`}
                  onClick={(event) => {
                    if (active) return;
                    onSelect(index);
                    const row = event.currentTarget.parentElement?.parentElement;
                    requestAnimationFrame(() => row?.scrollIntoView({ block: 'nearest' }));
                  }}
                >
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-black text-white ring-1 ring-line/10">
                    {job.icon}
                  </span>
                  <span className="text-[17px] font-medium tracking-tight sm:text-xl">{job.company}</span>
                  <span className="ml-auto font-mono text-[10px] text-stone-400 sm:text-xs">{job.period}</span>
                  <ChevronRight className="text-stone-500 transition-transform group-hover:text-accent group-aria-expanded:rotate-90 group-aria-expanded:text-accent" size={16} />
                </button>
              </h2>
              <div id={`job-${index}`} hidden={!active} className="pb-5 sm:pl-[52px]">
                <p className="mb-2 text-sm font-medium text-accent">{job.role}</p>
                <p className="text-[15px] leading-relaxed text-stone-300">{job.summary}</p>
                <a className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium hover:text-accent" href={job.href} target="_blank" rel="noopener noreferrer">
                  {job.project} <ArrowUpRight size={15} />
                </a>
              </div>
            </article>
          );
        })}
        <a href="https://github.com/samdenty" className="mt-4 inline-flex items-center gap-2 text-sm text-stone-400 hover:text-accent">
          GitHub activity <ArrowUpRight size={14} />
        </a>
      </div>
    </motion.section>
  );
}
