import type React from 'react';

const PALETTE = [
  ['#FDD835', '#FB8C00'],
  ['#26A69A', '#00897B'],
  ['#7E57C2', '#5E35B1'],
  ['#EF5350', '#E53935'],
  ['#42A5F5', '#1E88E5'],
  ['#66BB6A', '#43A047'],
  ['#FF7043', '#F4511E'],
  ['#EC407A', '#D81B60'],
];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function ObjectThumbnail({
  seed,
  src,
  className,
}: {
  seed: string;
  src?: string;
  className?: string;
}): React.ReactElement {
  if (src) {
    return (
      // biome-ignore lint/performance/noImgElement: <img> is correct for dynamic thumbnail URLs
      <img
        src={src}
        alt=''
        draggable={false}
        className={`pointer-events-none object-contain ${className ?? ''}`}
      />
    );
  }

  const hash = hashSeed(seed);
  const [from, to] = PALETTE[hash % PALETTE.length];
  const variant = hash % 3;
  const gradientId = `object-thumb-${hash}`;

  return (
    <svg
      viewBox='0 0 100 100'
      role='img'
      aria-hidden='true'
      className={className}
      preserveAspectRatio='xMidYMid meet'
    >
      <defs>
        <linearGradient id={gradientId} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor={from} />
          <stop offset='100%' stopColor={to} />
        </linearGradient>
      </defs>
      {variant === 0 && (
        <>
          <rect x='18' y='18' width='64' height='64' rx='12' fill={`url(#${gradientId})`} />
          <circle cx='50' cy='50' r='16' fill='#ffffff' opacity='0.85' />
        </>
      )}
      {variant === 1 && (
        <>
          <circle cx='50' cy='50' r='34' fill={`url(#${gradientId})`} />
          <rect x='40' y='40' width='20' height='20' rx='4' fill='#ffffff' opacity='0.85' />
        </>
      )}
      {variant === 2 && (
        <>
          <polygon points='50,16 84,84 16,84' fill={`url(#${gradientId})`} />
          <circle cx='50' cy='62' r='10' fill='#ffffff' opacity='0.85' />
        </>
      )}
    </svg>
  );
}
