'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Mail, ArrowUpRight, MapPin } from 'lucide-react';
import Work from './components/Work';
import Activity from './components/Activity';
import LightTrails from './components/LightTrails';
import { usePathname } from 'next/navigation';

const MacBook = dynamic(() => import('./components/MacBook'), { ssr: false });
const TubesBackground = dynamic(() => import('./components/TubesBackground'), {
  ssr: false,
});
const CuratorFeed = dynamic(() => import('./components/CuratorFeed'), {
  ssr: false,
});
const FlipAvatar = dynamic(() => import('./components/FlipAvatar'), {
  ssr: false,
});
const UvTorch = dynamic(() => import('./components/UvTorch'), { ssr: false });
const ThemeToggle = dynamic(() => import('./components/ThemeToggle'), {
  ssr: false,
  loading: () => <div className="h-[34px] w-[76px]" />,
});

const XIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const StrokeIcon = ({ size = 15, children }: { size?: number; children: ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

const GithubIcon = ({ size = 15 }: { size?: number }) => (
  <StrokeIcon size={size}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </StrokeIcon>
);

const LinkedinIcon = ({ size = 15 }: { size?: number }) => (
  <StrokeIcon size={size}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </StrokeIcon>
);

const InstagramIcon = ({ size = 15 }: { size?: number }) => (
  <StrokeIcon size={size}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </StrokeIcon>
);

const TikTokIcon = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .56.04.82.12V9.01a6.27 6.27 0 0 0-.82-.05A6.34 6.34 0 0 0 3.15 15.3a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.76 1.52V6.75a4.85 4.85 0 0 1-1-.06z" />
  </svg>
);

type DockButtonProps = {
  href: string;
  children: React.ReactNode;
  label: string;
  index: number;
  mouseX: MotionValue<number | null>;
};

const BASE_SIZE = 34;
const MAX_SIZE = 48;
const INFLUENCE = 88;

function DockButton({ href, children, label, index, mouseX }: DockButtonProps) {
  const ref = useRef<HTMLAnchorElement>(null);

  const distance = useTransform(mouseX, (val) => {
    if (val === null || !ref.current) return INFLUENCE * 2;
    const rect = ref.current.getBoundingClientRect();
    return val - (rect.left + rect.width / 2);
  });

  const sizeTransform = useTransform(
    distance,
    [-INFLUENCE, 0, INFLUENCE],
    [BASE_SIZE, MAX_SIZE, BASE_SIZE]
  );

  const size = useSpring(sizeTransform, { mass: 0.1, stiffness: 220, damping: 18 });
  const scale = useTransform(size, [BASE_SIZE, MAX_SIZE], [1, MAX_SIZE / BASE_SIZE]);

  return (
    <motion.a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      style={{
        width: BASE_SIZE,
        height: BASE_SIZE,
        scale,
        boxShadow: 'var(--dock-shadow)',
      }}
      className="relative flex items-center justify-center rounded-full border border-line/10 bg-chip/80 text-stone-200 backdrop-blur-sm transition-colors hover:bg-chip-hover hover:text-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.65 + index * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="flex items-center justify-center">{children}</span>
    </motion.a>
  );
}

const marqueeItems = [
  'TypeScript',
  'React',
  'Node.js',
  'WebContainers',
  'GraphQL',
  'Rust',
  'Three.js',
  'AI SDK',
  'Postgres',
  'Edge Functions',
];

const words = ['interfaces', 'developer tools', 'runtimes', 'AI products'];

function Typewriter() {
  const speed = 70;
  const pause = 3000;
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(words[0]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const current = words[index % words.length];
    if (!deleting && text === current) {
      const t = setTimeout(() => setDeleting(true), pause);
      return () => clearTimeout(t);
    }
    if (deleting && text === '') {
      const t = setTimeout(() => {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      }, 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => {
        setText((prev) =>
          deleting ? current.slice(0, prev.length - 1) : current.slice(0, prev.length + 1)
        );
      },
      deleting ? speed / 2 : speed
    );
    return () => clearTimeout(t);
  }, [text, deleting, index]);

  return <span className="cursor-blink">{text || ' '}</span>;
}

type PageId = 'index' | 'reels' | 'work' | 'about';

const IndexIconOutline = ({ size = 18 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden
    focusable="false"
  >
    <path
      d="M21 7V17C21 18.6569 19.6569 20 18 20H6C4.34315 20 3 18.6569 3 17V7C3 5.34315 4.34315 4 6 4L18 4C19.6569 4 21 5.34315 21 7Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13 10H18M15 14H18M9.667 14H7.333C6.597 14 6 14.597 6 15.333C6 15.701 6.298 16 6.667 16H10.333C10.5099 16 10.6796 15.9297 10.8046 15.8046C10.9297 15.6796 11 15.5099 11 15.333C11 14.597 10.403 14 9.667 14ZM9.5 10C9.5 10.2652 9.39464 10.5196 9.20711 10.7071C9.01957 10.8946 8.76522 11 8.5 11C8.23478 11 7.98043 10.8946 7.79289 10.7071C7.60536 10.5196 7.5 10.2652 7.5 10C7.5 9.73478 7.60536 9.48043 7.79289 9.29289C7.98043 9.10536 8.23478 9 8.5 9C8.76522 9 9.01957 9.10536 9.20711 9.29289C9.39464 9.48043 9.5 9.73478 9.5 10Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IndexIconFilled = ({ size = 18 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden
    focusable="false"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M22 8.8V8.759C22 7.954 22 7.289 21.956 6.749C21.91 6.186 21.811 5.669 21.564 5.184C21.1805 4.43139 20.5686 3.81949 19.816 3.436C19.331 3.189 18.814 3.09 18.252 3.044C17.71 3 17.046 3 16.242 3H7.758C6.953 3 6.288 3 5.748 3.044C5.185 3.09 4.668 3.189 4.183 3.436C3.43039 3.81949 2.81849 4.43139 2.435 5.184C2.188 5.669 2.089 6.186 2.043 6.748C2 7.29 2 7.954 2 8.758V15.242C2 16.047 2 16.712 2.044 17.252C2.09 17.815 2.189 18.332 2.436 18.817C2.81949 19.5696 3.43139 20.1815 4.184 20.565C4.669 20.812 5.186 20.911 5.748 20.957C6.29 21 6.954 21 7.758 21H16.241C17.046 21 17.711 21 18.251 20.956C18.814 20.91 19.331 20.811 19.816 20.564C20.5686 20.1805 21.1805 19.5686 21.564 18.816C21.811 18.331 21.91 17.814 21.956 17.252C22 16.711 22 16.046 22 15.242V8.8ZM5 15.333C5 14.7143 5.2458 14.1208 5.68332 13.6833C6.12084 13.2458 6.71425 13 7.333 13H9.667C10.2857 13 10.8792 13.2458 11.3167 13.6833C11.7542 14.1208 12 14.7143 12 15.333C12 16.253 11.254 17 10.333 17H6.667C5.747 17 5 16.254 5 15.333ZM8.5 8C7.96957 8 7.46086 8.21071 7.08579 8.58579C6.71071 8.96086 6.5 9.46957 6.5 10C6.5 10.5304 6.71071 11.0391 7.08579 11.4142C7.46086 11.7893 7.96957 12 8.5 12C9.03043 12 9.53914 11.7893 9.91421 11.4142C10.2893 11.0391 10.5 10.5304 10.5 10C10.5 9.46957 10.2893 8.96086 9.91421 8.58579C9.53914 8.21071 9.03043 8 8.5 8ZM12 10C12 9.73478 12.1054 9.48043 12.2929 9.29289C12.4804 9.10536 12.7348 9 13 9H18C18.2652 9 18.5196 9.10536 18.7071 9.29289C18.8946 9.48043 19 9.73478 19 10C19 10.2652 18.8946 10.5196 18.7071 10.7071C18.5196 10.8946 18.2652 11 18 11H13C12.7348 11 12.4804 10.8946 12.2929 10.7071C12.1054 10.5196 12 10.2652 12 10ZM15 13C14.7348 13 14.4804 13.1054 14.2929 13.2929C14.1054 13.4804 14 13.7348 14 14C14 14.2652 14.1054 14.5196 14.2929 14.7071C14.4804 14.8946 14.7348 15 15 15H18C18.2652 15 18.5196 14.8946 18.7071 14.7071C18.8946 14.5196 19 14.2652 19 14C19 13.7348 18.8946 13.4804 18.7071 13.2929C18.5196 13.1054 18.2652 13 18 13H15Z"
      fill="currentColor"
    />
  </svg>
);

const pages: { id: PageId; label: string }[] = [
  { id: 'index', label: 'Index' },
  { id: 'work', label: 'Work' },
  { id: 'reels', label: 'Reels' },
  { id: 'about', label: 'About' },
];

const pageHref = (p: PageId) => (p === 'index' ? '/' : `/${p}`);

function pageFromPath(pathname: string | null): PageId {
  const seg = (pathname ?? '/').replace(/\/+$/, '').split('/')[1] ?? '';
  return pages.some((p) => p.id === seg) ? (seg as PageId) : 'index';
}

const pageTitles: Record<PageId, string> = {
  index: 'Sam Denty — Software Engineer',
  work: 'Work — Sam Denty',
  reels: 'Reels — Sam Denty',
  about: 'About — Sam Denty',
};

function useHasVisited(active: boolean) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  return visited;
}

export default function App() {
  const birthDate = new Date(2002, 10, 21);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

  // Each section is a real route (/work, /reels, /about) so it survives reloads and
  // can be linked to. Switching uses history.pushState, which Next syncs into
  // usePathname without a server round-trip or remounting anything.
  const pathname = usePathname();
  const page = pageFromPath(pathname);
  const setPage = useCallback((next: PageId) => {
    const href = pageHref(next);
    if (window.location.pathname !== href) window.history.pushState(null, '', href);
  }, []);

  useEffect(() => {
    document.title = pageTitles[page];
  }, [page]);
  const torch = useRef({ x: 0, y: 0, opacity: 0, updates: new EventTarget() });
  const mouseX = useMotionValue<number | null>(null);
  const socials = [
    { href: 'https://x.com/samdenty', icon: <XIcon size={14} />, label: 'X' },
    { href: 'https://github.com/samdenty', icon: <GithubIcon size={15} />, label: 'GitHub' },
    { href: 'https://linkedin.com/in/samdenty', icon: <LinkedinIcon size={15} />, label: 'LinkedIn' },
    { href: 'https://instagram.com/sam.denty', icon: <InstagramIcon size={15} />, label: 'Instagram' },
    { href: 'https://www.tiktok.com/@sam.denty', icon: <TikTokIcon size={15} />, label: 'TikTok' },
    { href: 'mailto:samddenty@gmail.com', icon: <Mail size={15} />, label: 'Email' },
  ];

  const overlayOpen = page === 'about' || page === 'reels';
  const working = page === 'work';
  const visitedReels = useHasVisited(page === 'reels');
  const visitedStage = useHasVisited(!overlayOpen);
  const [project, setProject] = useState<number | undefined>(0);

  useEffect(() => {
    if (page === 'index') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPage('index');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page, setPage]);

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="fixed inset-0 overflow-hidden bg-canvas text-stone-100">
      {/* Top nav — sits above the stage so it never blurs */}
      <motion.header
        className="fixed inset-x-0 top-0 z-40 grid h-[72px] grid-cols-[auto_1fr] sm:grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-8 lg:px-10"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
      >
        <button
          type="button"
          aria-label="Sam Denty home"
          onClick={() => setPage('index')}
          className="hidden justify-self-start text-[26px] font-semibold leading-none tracking-[-.055em] sm:block"
        >
          sd<span className="text-accent">.</span>
        </button>
        <nav
          className="flex items-center gap-0.5 rounded-full border border-line/10 bg-chip/60 p-1 shadow-sm backdrop-blur-xl"
          aria-label="Sections"
        >
          {pages.map((p) => {
            const active = page === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-label={p.label}
                aria-pressed={active}
                onClick={() => setPage(active && p.id !== 'index' ? 'index' : p.id)}
                className={`relative inline-flex h-8 items-center justify-center rounded-full px-2 max-[360px]:px-1 sm:px-4 text-[14px] leading-none tracking-[-0.01em] outline-none transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-line/55 ${
                  active ? 'bg-line/10 text-stone-50 shadow-sm' : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {p.id === 'index' ? (
                  <span className="inline-flex size-[18px] items-center justify-center">
                    {active ? <IndexIconFilled size={18} /> : <IndexIconOutline size={18} />}
                  </span>
                ) : (
                  <span className="relative leading-none">{p.label}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="justify-self-end">
          <ThemeToggle />
        </div>
      </motion.header>

      {/* Stage — recedes (blur / scale / dim) behind About + Reels */}
      <div className={`stage absolute inset-0 ${overlayOpen ? 'stage--behind' : ''}`} aria-hidden={overlayOpen}>
        <TubesBackground paused={overlayOpen} />
        <LightTrails />
        <UvTorch torch={torch} paused={overlayOpen} />

        <div
          className={`no-scrollbar absolute inset-0 overflow-x-hidden ${
            working ? 'overflow-y-hidden' : 'overflow-y-auto'
          } lg:overflow-hidden`}
        >
          {/* Left column */}
          <section
            inert={working}
            className={`home-column relative z-10 flex w-full flex-col px-6 pb-12 pt-[112px] transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 lg:absolute lg:inset-y-0 lg:left-0 lg:w-[48%] lg:overflow-y-auto lg:pb-10 lg:pl-[6vw] lg:pr-6 lg:pt-[72px] no-scrollbar ${
              working ? 'pointer-events-none -translate-x-6 opacity-0 blur-sm' : ''
            }`}
          >
            <div className="mx-auto flex w-full max-w-xl flex-col lg:mx-0 lg:my-auto lg:py-6">
              {/* Identity */}
              <motion.div
                className="flex items-center"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease }}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <FlipAvatar size={56} />
                  <div className="flex min-w-0 flex-col justify-center gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xl font-semibold leading-none tracking-[-.035em] text-stone-50">
                        Sam Denty
                      </span>
                    </div>
                    <div className="flex h-[13px] items-center gap-1.5 text-[13px] leading-none text-stone-400">
                      <a
                        href="https://www.google.com/maps/search/?api=1&query=Westport%2C%20Ireland"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-stone-200"
                      >
                        <MapPin size={12} strokeWidth={2} className="text-accent" />
                        <span>Westport, Ireland</span>
                      </a>
                      <span className="text-stone-700" aria-hidden>
                        ·
                      </span>
                      <span className="group relative inline-flex cursor-help leading-none">
                        <button
                          type="button"
                          className="m-0 cursor-help appearance-none border-0 bg-transparent p-0 leading-none text-inherit focus:outline-none focus-visible:text-stone-200"
                          aria-describedby="birthday-tooltip"
                        >
                          {age}
                        </button>
                        <span
                          id="birthday-tooltip"
                          role="tooltip"
                          className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-line/10 bg-chip px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-stone-200 opacity-0 shadow-[0_10px_24px_rgb(var(--shadow-rgb)/0.3)] transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                        >
                          21 November 2002
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

              </motion.div>

              {/* Headline */}
              <motion.h1
                className="hero-title mt-9 text-stone-50"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.7, ease }}
              >
                I build
                <span className="hero-word">
                  {page === 'index' ? <Typewriter /> : words[0]}
                </span>
              </motion.h1>

              <motion.p
                className="mt-5 max-w-[42ch] text-[16px] leading-[1.6] tracking-[-.01em] text-stone-300 sm:text-[17px]"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6, ease }}
              >
                Software engineer focused on runtimes, devtools and the seams between humans and
                machines.
              </motion.p>

              <motion.div
                className="mt-7 flex flex-wrap items-center gap-6"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6, ease }}
              >
                <button
                  type="button"
                  onClick={() => setPage('work')}
                  className="group inline-flex items-center gap-3 rounded-full bg-stone-50 px-5 py-3 text-sm font-medium text-canvas transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  View work
                  <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </button>
                <a href="mailto:samddenty@gmail.com" className="inline-flex items-center gap-2 text-sm font-medium text-stone-200 transition-colors hover:text-accent">
                  Say hi <ArrowUpRight size={15} />
                </a>
              </motion.div>

              <div className="mt-6">
                <div
                  className="flex w-fit items-center gap-2.5"
                  onMouseMove={(e) => mouseX.set(e.clientX)}
                  onMouseLeave={() => mouseX.set(null)}
                >
                  {socials.map((s, i) => (
                    <DockButton key={s.href} href={s.href} label={s.label} index={i} mouseX={mouseX}>
                      {s.icon}
                    </DockButton>
                  ))}
                </div>
              </div>

              <motion.div
                className="-mx-3 mt-10 sm:mx-0"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.6, ease }}
              >
                {page === 'index' && <Activity />}
              </motion.div>

              {/* Tech marquee */}
              <motion.div
                className="relative mt-6 w-full overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.8 }}
                style={{
                  maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                  WebkitMaskImage:
                    'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
                }}
              >
                <div className="marquee-track flex w-max gap-8 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-stone-400">
                  {[...marqueeItems, ...marqueeItems].map((w, i) => (
                    <span key={i} className="inline-flex items-center gap-8">
                      {w}
                      <span className="text-accent">+</span>
                    </span>
                  ))}
                </div>
              </motion.div>
            </div>
          </section>

          {/* 3D MacBook — one full-viewport canvas; the camera does the framing.
              On mobile it's a soft, blurred backdrop behind the hero until Work. */}
          <div
            className={`fixed inset-0 transition-[filter,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              working ? 'work-laptop z-[5]' : 'z-0 max-lg:opacity-20 max-lg:blur-[5px]'
            }`}
            style={{
              maskImage: working
                ? undefined
                : 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
              WebkitMaskImage: working
                ? undefined
                : 'linear-gradient(to bottom, black 0%, black 80%, transparent 100%)',
            }}
          >
            {visitedStage && <MacBook paused={overlayOpen} torch={torch} focused={working} project={working ? project : undefined} />}
          </div>

          {working && <Work selected={project} onSelect={setProject} />}

          <motion.div
            className="pointer-events-none fixed bottom-8 right-10 z-10 hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-stone-400 lg:flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: working ? 0 : 1 }}
            transition={{ delay: working ? 0 : 1.2, duration: 0.6 }}
          >
            <span className="h-px w-8 bg-stone-700" />
            Drag to orbit
          </motion.div>
        </div>
      </div>

      {/* Overlay fill — dims everything (stage + tubes) like ikeacrisp */}
      <div
        aria-hidden
        className={`overlay-fill pointer-events-none fixed inset-0 z-30 bg-canvas ${
          overlayOpen ? 'opacity-70' : 'opacity-0'
        }`}
      />

      {/* Load Curator on first visit, then keep its filters and pagination. */}
      <div
        className={
          page === 'reels'
            ? 'overlay-panel no-scrollbar fixed inset-0 z-[35] overflow-y-auto px-6 pb-16 pt-[120px] sm:px-10 lg:px-14'
            : 'hidden'
        }
        aria-hidden={page !== 'reels'}
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          {page === 'reels' && (
            <div className="flex items-center gap-3">
              <h1 className="hero-word text-5xl sm:text-6xl">Reels</h1>
              <span className="h-px flex-1 bg-gradient-to-r from-line/15 to-transparent" />
            </div>
          )}
          {visitedReels && <CuratorFeed active={page === 'reels'} />}
        </div>
      </div>

      {/* About */}
      {page === 'about' && (
        <motion.section
          className="overlay-panel no-scrollbar fixed inset-0 z-[35] overflow-y-auto px-6 pb-16 pt-[120px] sm:px-10 lg:px-14"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
        >
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <FlipAvatar size={84} />
            <h1 className="text-5xl font-medium tracking-[-.06em] text-stone-50 sm:text-7xl">
              Sam <span className="hero-word !inline">Denty</span>
            </h1>
            <p className="text-[15px] leading-[1.65] text-stone-300">
              Software engineer focused on runtimes, developer tools, and the seams between humans
              and machines. Based in Westport, Ireland.
            </p>
            <a className="inline-flex w-fit items-center gap-2 text-accent hover:underline" href="mailto:samddenty@gmail.com">
              samddenty@gmail.com <ArrowUpRight size={16} />
            </a>
          </div>
        </motion.section>
      )}
    </div>
  );
}
