/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from 'react';

type Job = {
  company: string;
  role: string;
  period: string;
  current?: boolean;
  summary: string;
  project: string;
  href: string;
  landscape: number;
  sky: [string, string, string, string];
  icon: ReactNode;
};

export const jobs: Job[] = [
  {
    company: 'Strava Widget',
    landscape: -1,
    role: 'Creator',
    period: 'Oct 2026',
    current: true,
    summary: 'I built a widget that turns Strava activities into a live training log for personal websites. The one on my homepage tracks my own runs and rides.',
    project: 'Strava Widget',
    href: 'https://strava-widget.com',
    sky: ['#140a1c', '#722339', '#fc5210', '#fff3a7'],
    icon: <img src="/strava-widget.svg" alt="" width="40" height="40" />,
  },
  {
    company: 'Attio',
    landscape: -2,
    role: 'Software Engineer',
    period: 'Jul 2026',
    summary: 'I work on Attio, a CRM that brings customer records, conversations and workflows together in one place.',
    project: 'Attio',
    href: 'https://attio.com',
    sky: ['#030917', '#253454', '#729cdb', '#fff6df'],
    icon: <img src="/attio.ico" alt="" width="40" height="40" />,
  },
  {
    company: 'Vercel',
    landscape: 0,
    role: 'AI Software Engineer',
    period: 'From 2025',
    summary: 'Removing unused code from v0’s prompts saved $1M in token costs. I helped ship AI Gateway and improved the AI SDK for first-time contributors.',
    project: 'AI Gateway',
    href: 'https://vercel.com/ai-gateway',
    sky: ['#070816', '#372447', '#fa7142', '#ffedb9'],
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2L24 22H0z" /></svg>,
  },
  {
    company: 'bolt.new',
    landscape: 1,
    role: 'Founding Engineer at StackBlitz',
    period: 'Launch team',
    summary: 'I was one of 15 people who shipped Bolt, bringing AI chat and a development environment into the same browser tab. Bolt reached $40M in annual recurring revenue in five months.',
    project: 'bolt.new',
    href: 'https://bolt.new',
    sky: ['#040b19', '#13388d', '#2c99ff', '#b6ffff'],
    icon: <img src="/bolt.svg" alt="" width="40" height="40" />,
  },
  {
    company: 'use-stick-to-bottom',
    landscape: 2,
    role: 'Open source · React',
    period: '2024 — 2025',
    summary: 'I built use-stick-to-bottom to keep streaming chats in view without fighting the reader’s scroll. I also built react-ai-flow for animating streamed text.',
    project: 'use-stick-to-bottom',
    href: 'https://www.npmjs.com/package/use-stick-to-bottom',
    sky: ['#07151a', '#0b4641', '#40b594', '#efffc8'],
    icon: <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden><path fill="#cb3837" d="M0 0h32v32H0z"/><path fill="#fff" d="M6 6h20v20h-5V11h-5v15H6z"/></svg>,
  },
  {
    company: 'StackBlitz',
    landscape: 3,
    role: 'Founding Engineer',
    period: '2017 — 2025',
    summary: 'I built a multithreaded filesystem in Rust and WebAssembly for WebContainers, a Node.js runtime that runs in the browser. I also wrote its first shell and led our browser port of VS Code.',
    project: 'WebContainers',
    href: 'https://webcontainers.io',
    sky: ['#080820', '#302685', '#717bff', '#94f5ff'],
    icon: <img src="/stackblitz.svg" alt="" width="40" height="40" />,
  },
  {
    company: 'GQLess',
    landscape: 4,
    role: 'Founder',
    period: '2019 — 2022',
    summary: 'I built a GraphQL client that turns JavaScript property reads into queries. I also worked on a compiler that analyzes app code to preload data before a component renders.',
    project: 'GQty',
    href: 'https://github.com/gqty-dev/gqty',
    sky: ['#140821', '#602164', '#ef489e', '#ffddb1'],
    icon: <img src="/gqty.ico" alt="" width="26" height="26" />,
  },
  {
    company: 'WidgetBot',
    landscape: 5,
    role: 'Founder',
    period: '2016 — 2019',
    summary: 'I founded and sold WidgetBot, a way to embed live Discord conversations on any website. I scaled the service to millions of users and billions of requests a month.',
    project: 'WidgetBot',
    href: 'https://widgetbot.io',
    sky: ['#0c0a23', '#482186', '#b66dff', '#ffe4fa'],
    icon: <img src="/widgetbot.svg" alt="" width="26" height="26" />,
  },
];
