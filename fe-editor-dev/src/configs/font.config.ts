import localFont from 'next/font/local';

// Self-hosted to avoid fetching from Google Fonts at build time (works offline).
// Uses the variable font already bundled in the repo for the text engine.
export const InterFont = localFont({
  src: '../fonts/Inter-Variable.woff2',
  display: 'swap',
  style: 'normal',
  weight: '300 700',
  variable: '--font-inter',
});
