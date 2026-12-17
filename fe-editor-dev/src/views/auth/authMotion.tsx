import { MotionConfig, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

/** Stagger container: logo first, card after (80ms). */
export const entranceContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

/** Shared entrance/exit for logo + card (fade + slight rise, expo ease-out). */
export const entranceItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } },
};

/**
 * Wraps auth screens so motion honors the user's reduced-motion preference
 * (transforms are dropped, opacity-only fades remain).
 */
export function AuthMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion='user'>{children}</MotionConfig>;
}
