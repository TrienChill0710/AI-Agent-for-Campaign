import type { CSSProperties } from 'react';
import { checkerboard } from '@/utils/swatch.util';

const isImage = (fill: string) => fill.startsWith('http') || fill.startsWith('/');

/** `#rrggbbaa` below full alpha, which is how the services hand over a code under 100% opacity. */
export const isTranslucentFill = (fill: string) => /^#[0-9a-f]{6}(?!ff)[0-9a-f]{2}$/i.test(fill);

/**
 * A colour has no file of its own, so from the API its fill is an uploaded swatch image.
 * With `checker` (the checker's period in px) a translucent colour sits on a checkerboard.
 */
export const paletteFillStyle = (fill: string, checker?: number): CSSProperties => {
  if (isImage(fill)) {
    return {
      backgroundImage: `url(${fill})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  return checker && isTranslucentFill(fill)
    ? { background: `linear-gradient(${fill}, ${fill}), ${checkerboard(checker)}` }
    : { backgroundColor: fill };
};

/** What a palette slot shows when it has no colour yet. */
export const EMPTY_PALETTE_FILL: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(45deg, var(--border-neutral-light) 0 1px, transparent 1px 6px)',
};
