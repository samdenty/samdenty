'use client';

/* eslint-disable @next/next/no-img-element */

import type { ReactNode } from 'react';
import {
  Lock,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  X,
  Minus,
  Square,
  MoreVertical,
  Star,
  MapPin,
  Link as LinkIcon,
} from 'lucide-react';

export const SCREEN_PX_W = 1280;
export const SCREEN_PX_H = 800;

const HEATMAP =
  'https://gh-heat.anishroy.com/api/samdenty/svg?darkMode=true&transparent=true';

const GitHubMark = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.68 7.68 0 0 1 8 4.77c.68.003 1.36.092 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

const VercelIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2L24 22H0z" />
  </svg>
);

type Job = {
  company: string;
  role: string;
  period: string;
  summary: string;
  accent: string;
  iconBg: string;
  iconFg: string;
  icon: ReactNode;
};

const jobs: Job[] = [
  {
    company: 'Vercel',
    role: 'AI Software Engineer',
    period: '2025 — Present',
    summary: 'Building the AI layer on top of the world’s fastest frontend cloud.',
    accent: '#ffffff',
    iconBg: '#000',
    iconFg: '#fff',
    icon: <VercelIcon size={20} />,
  },
  {
    company: 'bolt.new',
    role: 'Senior Software Engineer',
    period: '2022 — 2025',
    summary: 'Scaled an idea into one of the fastest-growing AI products of the year.',
    accent: '#f5c542',
    iconBg: '#0B0B0B',
    iconFg: '#f5c542',
    icon: <img src="/bolt.svg" alt="" style={{ width: 40, height: 40 }} />,
  },
  {
    company: 'gqty',
    role: 'Founder',
    period: '2019 — 2022',
    summary: 'A no-query GraphQL client that feels like plain JavaScript.',
    accent: '#e535ab',
    iconBg: '#0B0B0B',
    iconFg: '#e535ab',
    icon: <img src="/gqty.ico" alt="" style={{ width: 26, height: 26 }} />,
  },
  {
    company: 'StackBlitz',
    role: 'Founding Engineer',
    period: '2018 — 2020',
    summary: 'Built a Node.js runtime that runs entirely inside the browser.',
    accent: '#1389fd',
    iconBg: '#0B0B0B',
    iconFg: '#1389fd',
    icon: (
      <img
        src="/stackblitz.svg"
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    ),
  },
  {
    company: 'WidgetBot',
    role: 'Founder',
    period: '2016 — 2019',
    summary: 'Pixel-perfect Discord chat, embedded on any website.',
    accent: '#d97757',
    iconBg: '#0B0B0B',
    iconFg: '#d97757',
    icon: <img src="/widgetbot.svg" alt="" style={{ width: 26, height: 26 }} />,
  },
];

function JobCard({ job }: { job: Job }) {
  return (
    <article
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        minWidth: 0,
        padding: '18px 16px 16px',
        borderRadius: 16,
        background:
          'linear-gradient(180deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.02) 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 16,
          right: 16,
          height: 2,
          borderRadius: 99,
          background: job.accent,
          boxShadow: `0 0 16px ${job.accent}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -40,
          right: -30,
          width: 120,
          height: 120,
          background: job.accent,
          opacity: 0.14,
          filter: 'blur(36px)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: 12,
            background: job.iconBg,
            color: job.iconFg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {job.icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: '#fafaf9',
              lineHeight: 1.15,
            }}
          >
            {job.company}
          </div>
          <div
            style={{
              marginTop: 3,
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 10,
              letterSpacing: '0.04em',
              color: 'rgba(250,250,249,0.45)',
            }}
          >
            {job.period}
          </div>
        </div>
      </div>
      <div style={{ fontSize: 13, color: job.accent, fontWeight: 500, lineHeight: 1.3 }}>
        {job.role}
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 13,
          lineHeight: 1.45,
          color: 'rgba(245,245,245,0.62)',
        }}
      >
        {job.summary}
      </p>
    </article>
  );
}

export default function MacScreen() {
  return (
    <div
      style={{
        width: SCREEN_PX_W,
        height: SCREEN_PX_H,
        position: 'relative',
        overflow: 'hidden',
        fontFamily: '-apple-system, "SF Pro Display", system-ui, sans-serif',
        color: '#E8ECF4',
        background: '#000',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 220,
          height: 34,
          background: '#000',
          borderBottomLeftRadius: 18,
          borderBottomRightRadius: 18,
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#1a1a1d',
            boxShadow: 'inset 0 0 2px rgba(255,255,255,0.15)',
          }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 28,
          background: 'rgba(15, 15, 15, 0.85)',
          backdropFilter: 'blur(20px)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          fontSize: 13,
          color: 'rgba(235,238,245,0.95)',
          gap: 18,
          borderBottom: '1px solid rgba(255,255,255,0.04)',
          zIndex: 25,
        }}
      >
        <span style={{ fontWeight: 700 }}>&#63743;</span>
        <span style={{ fontWeight: 600 }}>Chrome</span>
        <span>File</span>
        <span>Edit</span>
        <span>View</span>
        <span>History</span>
        <span>Bookmarks</span>
        <span>Window</span>
        <span>Help</span>
        <div style={{ flex: 1 }} />
        <span style={{ opacity: 0.85 }}>Sat Nov 28</span>
        <span style={{ opacity: 0.85 }}>3:26 PM</span>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 0,
          right: 0,
          bottom: 0,
          background: '#161616',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            background: '#202020',
            paddingTop: 8,
            paddingLeft: 12,
            gap: 2,
            height: 40,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#2a2a2a',
              padding: '8px 14px',
              borderTopLeftRadius: 10,
              borderTopRightRadius: 10,
              minWidth: 200,
              fontSize: 12,
              color: '#E5E5E5',
            }}
          >
            <GitHubMark size={14} />
            <span>samdenty</span>
            <X size={12} color="#A3A3A3" />
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingRight: 8, paddingBottom: 6 }}>
            <Minus size={14} color="#A3A3A3" />
            <Square size={12} color="#A3A3A3" />
            <X size={14} color="#A3A3A3" />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#2a2a2a',
            padding: '8px 14px',
            height: 44,
          }}
        >
          <ChevronLeft size={18} color="#A3A3A3" />
          <ChevronRight size={18} color="#A3A3A3" />
          <RotateCw size={16} color="#A3A3A3" />
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#141414',
              borderRadius: 9999,
              padding: '6px 14px',
              fontSize: 13,
              marginLeft: 6,
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <Lock size={12} color="#3fb950" />
            <span style={{ color: 'rgba(255,255,255,0.45)' }}>github.com/</span>
            <span style={{ color: '#fafaf9' }}>samdenty</span>
            <div style={{ flex: 1 }} />
            <Star size={14} color="#A3A3A3" />
          </div>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 9999,
              overflow: 'hidden',
              marginLeft: 6,
              border: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <img
              src="https://github.com/samdenty.png"
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
          <MoreVertical size={16} color="#A3A3A3" />
        </div>

        <div
          style={{
            flex: 1,
            overflow: 'hidden',
            background:
              'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(217,119,87,0.16), transparent 55%), #0c0d10',
            padding: '22px 28px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <img
              src="https://github.com/samdenty.png"
              alt=""
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                objectFit: 'cover',
                boxShadow: '0 0 0 3px rgba(217,119,87,0.35), 0 12px 30px rgba(0,0,0,0.45)',
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <h1
                  style={{
                    margin: 0,
                    fontFamily: 'Allo, system-ui, sans-serif',
                    fontWeight: 300,
                    fontSize: 36,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                    color: '#fafaf9',
                    fontVariationSettings: '"opsz" 32, "ROND" 50',
                  }}
                >
                  Sam Denty
                </h1>
                <span style={{ fontSize: 16, color: 'rgba(250,250,249,0.45)' }}>samdenty</span>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 15, color: 'rgba(245,245,245,0.78)' }}>
                24 · Software Engineer
              </p>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                fontSize: 13,
                color: 'rgba(245,245,245,0.62)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={13} color="#d97757" />
                Ireland
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <LinkIcon size={13} color="#d97757" />
                samdenty.com
              </span>
              <span>
                <strong style={{ color: '#fafaf9', fontWeight: 600 }}>767</strong> followers
              </span>
              <span>
                <strong style={{ color: '#fafaf9', fontWeight: 600 }}>111</strong> following
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 11,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: '#d97757',
              }}
            >
              Experience
            </span>
            <span style={{ height: 1, flex: 1, background: 'linear-gradient(90deg, rgba(217,119,87,0.45), transparent)' }} />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: 12,
            }}
          >
            {jobs.map((job) => (
              <JobCard key={job.company} job={job} />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2 }}>
            <GitHubMark size={14} />
            <span style={{ fontSize: 13, color: 'rgba(245,245,245,0.72)' }}>
              <strong style={{ color: '#fafaf9', fontWeight: 600 }}>747</strong> contributions
              in the last year
            </span>
            <span style={{ height: 1, flex: 1, background: 'linear-gradient(90deg, rgba(255,255,255,0.12), transparent)' }} />
          </div>

          <a
            href="https://github.com/samdenty"
            style={{
              display: 'block',
              borderRadius: 14,
              padding: '12px 14px 8px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <img
              src={HEATMAP}
              alt="GitHub contributions for samdenty"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </a>
        </div>
      </div>
    </div>
  );
}
