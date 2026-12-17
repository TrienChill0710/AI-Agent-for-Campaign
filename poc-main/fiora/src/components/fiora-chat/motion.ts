import { type Transition, useReducedMotion } from 'motion/react';

/**
 * Fiora motion tokens for motion/react. Mirrors `fioraTokens.css`; change both together.
 *
 * The feel is "glide": light and soft. A plain ease-out that starts gently (a
 * steep curve drops too much in the first frame and reads as a jerk), long
 * enough to see, tiny moves (≤ 4px), no spring, bounce or pop. This is the
 * reasoning-status motion Ken signed off, applied everywhere.
 */
export const FIORA_EASE = [0, 0, 0.58, 1] as const;

export const FIORA_DURATION = {
  /** hover, ×, tooltip, button state, composer height */
  fast: 0.18,
  /** chip, menu, new message, step height */
  base: 0.28,
  /** large blocks */
  slow: 0.36,
  /** small crossfades (icons) */
  crossfade: 0.24,
  /** soft fade for reply parts: in, and out before anything folds */
  soft: 0.32,
  /** menu exit */
  exit: 0.16,
  reduced: 0.08,
} as const;

/** Glide swap (text or content replaced in place): slide up + fade + subtle blur. */
export const FIORA_SWAP = {
  inMs: 360,
  outMs: 260,
  /** The new one starts a beat after the old, so they never read as stacked. */
  inDelayMs: 60,
  slidePx: 3,
  blurPx: 1.5,
} as const;

/** Word-by-word text fade; mirrors --fiora-duration-word / --fiora-word-stagger. */
export const FIORA_WORD_FADE_MS = 400;
export const FIORA_WORD_STAGGER_MS = 40;

/** Max rise in px; content only ever moves bottom → top. */
export const FIORA_SHIFT = 4;

/** Gap between result blocks (text → plan → buttons → actions): one finishes, then the next. */
export const FIORA_BLOCK_STAGGER_MS = 240;

export function fioraTween(duration: number, delay = 0): Transition {
  return { type: 'tween', ease: FIORA_EASE, duration, delay };
}

/**
 * Props for a motion element that swaps in place (inside AnimatePresence
 * mode='sync' with a shared grid cell): old drifts up, fades and softens while
 * the new one rises from just below, fades in and sharpens.
 */
export function fioraSwapMotion(reduce: boolean) {
  const slide = reduce ? 0 : FIORA_SWAP.slidePx;
  const blur = `blur(${reduce ? 0 : FIORA_SWAP.blurPx}px)`;
  const swapIn = reduce
    ? fioraTween(FIORA_DURATION.reduced)
    : fioraTween(FIORA_SWAP.inMs / 1000, FIORA_SWAP.inDelayMs / 1000);
  const swapOut = fioraTween(reduce ? FIORA_DURATION.reduced : FIORA_SWAP.outMs / 1000);
  return {
    initial: { opacity: 0, y: slide, filter: blur },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)', transition: swapIn },
    exit: { opacity: 0, y: -slide, filter: blur, transition: swapOut },
  };
}

export interface FioraMotion {
  reduce: boolean;
  /** Duration in seconds, collapsed to a short fade when reduced motion is on. */
  d: (key: keyof typeof FIORA_DURATION) => number;
  /** Rise distance, 0 when reduced motion is on. */
  shift: number;
}

export function useFioraMotion(): FioraMotion {
  const reduce = useReducedMotion() ?? false;
  return {
    reduce,
    d: (key) => (reduce ? FIORA_DURATION.reduced : FIORA_DURATION[key]),
    shift: reduce ? 0 : FIORA_SHIFT,
  };
}

/**
 * The one way every Fiora block appears and disappears.
 * In: rise FIORA_SHIFT px and fade in (soft). Out: leave like a reasoning
 * status (drift up, fade, soft blur), and only once fully invisible does the
 * block's space fold away (height, then base).
 */
export function useFioraBlockMotion() {
  const { d, shift, reduce } = useFioraMotion();
  const swapExit = fioraSwapMotion(reduce).exit;
  const fadeThenFold = {
    ...swapExit,
    height: 0,
    paddingTop: 0,
    transition: {
      opacity: swapExit.transition,
      y: swapExit.transition,
      filter: swapExit.transition,
      height: fioraTween(d('base'), swapExit.transition.duration),
      paddingTop: fioraTween(d('base'), swapExit.transition.duration),
    },
  };
  return {
    fadeThenFold,
    blockMotion: {
      initial: { opacity: 0, y: shift },
      animate: { opacity: 1, y: 0 },
      exit: fadeThenFold,
      transition: fioraTween(d('soft')),
    },
    shift,
  };
}
