'use client';

import { useEffect, useRef } from 'react';
import './curator.css';

const SCRIPT_ID = 'curator-feed-script';
const SCRIPT_SRC =
  'https://cdn.curator.io/published/cc99f4cd-6b9b-4e34-93b5-cdd2b3dc5e0d.js';
const FEED_ID = 'curator-feed-default-feed-layout';

export default function CuratorFeed({ active }: { active: boolean }) {
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.charset = 'UTF-8';
    script.src = SCRIPT_SRC;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    if (!active) {
      // Curator can restart autoplay after the active section changes.
      const pause = () => feed.querySelectorAll('video').forEach((video) => video.pause());
      pause();
      feed.addEventListener('play', pause, true);
      return () => feed.removeEventListener('play', pause, true);
    }
    if (!('IntersectionObserver' in window)) return;

    // Curator owns pagination and may replace the button after a filter change.
    let button: HTMLButtonElement | null = null;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target === button && !button.disabled &&
            button.getAttribute('aria-busy') !== 'true' && button.offsetHeight) {
          button.click();
        }
      }
    }, { root: feed.closest('.overlay-panel'), rootMargin: '0px 0px 500px' });

    function watchButton() {
      const next = feedRef.current?.querySelector<HTMLButtonElement>('button.crt-load-more') ?? null;
      if (button === next) return;
      observer.disconnect();
      button = next;
      if (button) observer.observe(button);
    }

    const mutations = new MutationObserver(watchButton);
    mutations.observe(feed, { childList: true, subtree: true });
    watchButton();
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, [active]);

  return (
    <div
      ref={feedRef}
      id={FEED_ID}
      className="curator-feed min-h-[180px] [&_a.crt-logo]:!text-[#78716c] [&_a.crt-logo]:!text-[10px] [&_a.crt-logo]:!opacity-60"
    >
      <a
        href="https://curator.io"
        target="_blank"
        rel="noopener noreferrer"
        className="crt-logo crt-tag"
      >
        Powered by Curator.io
      </a>
    </div>
  );
}
