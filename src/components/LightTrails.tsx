import { memo } from 'react';

// Fan out a single sweep behind the laptop, pinching the strands at the bend.
export default memo(function LightTrails() {
  return (
    <svg
      aria-hidden
      className="light-trails pointer-events-none absolute inset-0 h-full w-full text-accent"
      viewBox="0 0 1440 900"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="filament" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset=".28" stopColor="currentColor" stopOpacity=".4" />
          <stop offset=".56" stopColor="currentColor" />
          <stop offset=".78" stopColor="#ffc799" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".25" />
        </linearGradient>
      </defs>
      {Array.from({ length: 44 }, (_, i) => (
        <path
          key={i}
          d={`M 210 ${970 - i * 4} C 840 ${940 - i * 12} ${520 + i * 11} ${80 + i * 15} 1550 ${-80 + i * 9}`}
          stroke="url(#filament)"
          strokeWidth={i === 17 ? 1.6 : 0.8}
          opacity={i === 17 ? 0.9 : (0.08 + Math.sin(i / 44 * Math.PI) * 0.26).toFixed(3)}
        />
      ))}
    </svg>
  );
});
