import { ArrowUpRight } from 'lucide-react';
import { useTheme } from '../theme';

export default function Activity() {
  const theme = useTheme();
  return (
    <section className="overflow-hidden rounded-2xl border border-line/10 bg-panel/60">
      <h2 className="activity-heading relative flex items-center gap-3 overflow-hidden px-5 py-3">
        <svg aria-hidden className="absolute inset-y-0 right-0 h-full w-3/5 text-accent" viewBox="0 0 250 76" preserveAspectRatio="none">
          {Array.from({ length: 17 }, (_, i) => (
            <path key={i} d={`M0 85 Q45 ${63 + i} 68 ${48 + i * 2} T127 ${38 + i * 3} L161 ${9 + i * 4} L180 ${26 + i * 3} L197 ${18 + i * 4} Q221 ${47 + i * 2} 260 ${36 + i * 4}`}
              stroke="currentColor" fill="none" strokeWidth=".8" opacity={0.65 - i * 0.03} />
          ))}
        </svg>
        <svg aria-hidden width="23" height="26" viewBox="0 0 24 26" fill="#fc5200">
          <path d="M9 0 1 16h5l3-6 3 6h5z" />
          <path opacity=".6" d="M12 16h4l2 4 2-4h4l-6 10z" />
        </svg>
        <span className="relative flex flex-col gap-1">
          <span className="font-mono text-[9px] uppercase tracking-[.18em] text-stone-400">Off the keyboard</span>
          <span className="text-sm font-medium">Strava activity</span>
        </span>
        <a
          className="relative ml-auto grid size-8 place-items-center rounded-full border border-line/10 bg-panel/80 hover:text-accent"
          href="https://www.strava.com/athletes/98712875"
          aria-label="View activity on Strava"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ArrowUpRight size={16} />
        </a>
      </h2>
      <iframe
        key={theme}
        src={`https://strava-widget.com/embed/98712875?theme=${theme}`}
        className="block h-[200px] w-full"
        title="Strava activity"
      />
    </section>
  );
}
