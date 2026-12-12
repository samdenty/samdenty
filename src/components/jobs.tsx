/* eslint-disable @next/next/no-img-element */
import { Package } from 'lucide-react';
import type { ReactNode } from 'react';

type Job = {
  company: string;
  role: string;
  period: string;
  summary: string;
  project: string;
  href: string;
  sky: [string, string, string, string];
  icon: ReactNode;
};

export const jobs: Job[] = [
  {
    company: 'Vercel',
    role: 'AI Software Engineer',
    period: '2025 — Present',
    summary: 'Removing unused code from v0’s prompts saved $1M in token costs. I helped ship AI Gateway and improved the AI SDK for first-time contributors.',
    project: 'AI Gateway',
    href: 'https://vercel.com/ai-gateway',
    sky: ['#070816', '#372447', '#fa7142', '#ffedb9'],
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2L24 22H0z" /></svg>,
  },
  {
    company: 'bolt.new',
    role: 'Founding Engineer at StackBlitz',
    period: 'Launch team',
    summary: 'I was one of 15 people who shipped Bolt, bringing AI chat and a development environment into the same browser tab. Bolt reached $40M in annual recurring revenue in five months.',
    project: 'bolt.new',
    href: 'https://bolt.new',
    sky: ['#040b19', '#13388d', '#2c99ff', '#b6ffff'],
    icon: <img src="/bolt.svg" alt="" width="40" height="40" />,
  },
  {
    company: 'Open source',
    role: 'OSS Engineer',
    period: '2024 — 2025',
    summary: 'I built use-stick-to-bottom to keep streaming chats in view without fighting the reader’s scroll. It reached 2 million weekly downloads. I also built react-ai-flow for animating streamed text.',
    project: 'use-stick-to-bottom',
    href: 'https://www.npmjs.com/package/use-stick-to-bottom',
    sky: ['#07151a', '#0b4641', '#40b594', '#efffc8'],
    icon: <Package size={23} color="#6ee7b7" />,
  },
  {
    company: 'StackBlitz',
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
    role: 'Founder',
    period: '2019 — 2022',
    summary: 'I built a GraphQL client that turns JavaScript property reads into queries. I also worked on a compiler that analyzes app code to preload data before a component renders.',
    project: 'GQty',
    href: 'https://gqty.dev',
    sky: ['#140821', '#602164', '#ef489e', '#ffddb1'],
    icon: <img src="/gqty.ico" alt="" width="26" height="26" />,
  },
  {
    company: 'WidgetBot',
    role: 'Founder',
    period: '2016 — 2019',
    summary: 'I founded and sold WidgetBot, a way to embed live Discord conversations on any website. I scaled the service to millions of users and billions of requests a month.',
    project: 'WidgetBot',
    href: 'https://widgetbot.io',
    sky: ['#0c0a23', '#482186', '#b66dff', '#ffe4fa'],
    icon: <img src="/widgetbot.svg" alt="" width="26" height="26" />,
  },
];
