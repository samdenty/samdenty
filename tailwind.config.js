/** @type {import('tailwindcss').Config} */

// Every colour the site uses resolves to a CSS variable so `data-theme` on <html>
// can swap the whole palette (see app/globals.css). Stone is inverted in light mode,
// so `text-stone-50` always means "strongest ink" regardless of theme.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const stoneSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const config = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        stone: Object.fromEntries(stoneSteps.map((s) => [s, v(`stone-${s}`)])),
        canvas: v('canvas'),
        panel: v('panel'),
        chip: { DEFAULT: v('chip'), hover: v('chip-hover') },
        line: v('line'),
        accent: { DEFAULT: v('accent'), soft: v('accent-soft') },
      },
    },
  },
  plugins: [],
};

export default config;
