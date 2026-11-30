'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const FRONT = 'https://github.com/samdenty.png';
const BACK = '/avatar-flip.png';
const FAVICON_FRONT = '/favicon.ico';
const FAVICON_BACK = '/favicon-flip.png';

function setFavicon(href: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = href;
}

/*
 * Safari ignores backface-visibility when it snapshots the page for a View
 * Transition (the theme wave), so both faces would show at once. Hide the face
 * that's turned away outright. The swap is delayed to when the card is edge-on
 * (~90°, about 0.1s into the 0.5s back-out flip) so it's invisible mid-turn.
 */
const FLIP_EDGE_ON = '0.1s';
const faceVisibility = (showing: boolean) => ({
  visibility: showing ? ('visible' as const) : ('hidden' as const),
  transition: `visibility 0s linear ${FLIP_EDGE_ON}`,
});

type FlipAvatarProps = {
  size?: number;
};

export default function FlipAvatar({ size = 56 }: FlipAvatarProps) {
  // Hover flips it; a click flips it again on top of that (and the click sticks).
  const [hovered, setHovered] = useState(false);
  const [toggled, setToggled] = useState(false);
  const flipped = hovered !== toggled;

  useEffect(() => {
    setFavicon(flipped ? FAVICON_BACK : FAVICON_FRONT);
    return () => setFavicon(FAVICON_FRONT);
  }, [flipped]);

  return (
    <motion.button
      type="button"
      aria-label={flipped ? 'Flip avatar back to photo' : 'Flip avatar to painting'}
      aria-pressed={toggled}
      // Mouse only: on touch a tap also fires enter, which would cancel the click.
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      onClick={() => setToggled((v) => !v)}
      className="relative shrink-0 rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      style={{
        width: size,
        height: size,
        perspective: 600,
        cursor: 'pointer',
        boxShadow: "var(--avatar-shadow)",
      }}
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.1, type: 'spring', stiffness: 240, damping: 20 }}
    >
      <div
        className="avatar-flip-inner relative h-full w-full"
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        <span
          className="absolute inset-0 overflow-hidden rounded-full ring-1 ring-line/10"
          style={{ backfaceVisibility: 'hidden', ...faceVisibility(!flipped) }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={FRONT}
            alt="Sam Denty"
            width={size}
            height={size}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </span>
        <span
          className="absolute inset-0 overflow-hidden rounded-full ring-1 ring-line/10"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            ...faceVisibility(flipped),
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BACK}
            alt="Sam Denty painted portrait"
            width={size}
            height={size}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </span>
      </div>
    </motion.button>
  );
}
