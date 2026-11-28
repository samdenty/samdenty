'use client';

import { useEffect, useRef } from 'react';

const SCRIPT_ID = 'curator-feed-script';
const SCRIPT_SRC =
  'https://cdn.curator.io/published/cc99f4cd-6b9b-4e34-93b5-cdd2b3dc5e0d.js';
const FEED_ID = 'curator-feed-default-feed-layout';

export default function CuratorFeed() {
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;

    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.charset = 'UTF-8';
    script.src = SCRIPT_SRC;
    document.body.appendChild(script);
  }, []);

  return (
    <div
      id={FEED_ID}
      className="curator-feed min-h-[180px] [&_a.crt-logo]:!text-stone-600 [&_a.crt-logo]:!text-[10px] [&_a.crt-logo]:!opacity-60"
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
