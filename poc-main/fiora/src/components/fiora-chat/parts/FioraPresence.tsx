'use client';

import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useFioraBlockMotion } from '../motion';

export interface FioraPresenceProps {
  show: boolean;
  children: ReactNode;
  /**
   * fade: rise and fade in · rise: only rise (the child fades itself, e.g.
   * words or action rows) · none: appear as is.
   */
  enter?: 'fade' | 'rise' | 'none';
  /** Play the entrance on first mount too. Off for content already on screen. */
  animateOnMount?: boolean;
  className?: string;
}

/**
 * Shows or hides any Fiora block with the shared motion: in = soft rise and
 * fade; out = drift up, fade and blur, then the space folds.
 */
export function FioraPresence({
  show,
  children,
  enter = 'fade',
  animateOnMount = true,
  className,
}: FioraPresenceProps) {
  const { blockMotion, shift } = useFioraBlockMotion();
  const initial = enter === 'fade' ? blockMotion.initial : enter === 'rise' ? { y: shift } : false;
  return (
    <AnimatePresence initial={animateOnMount}>
      {show && (
        <motion.div key='block' className={className} {...blockMotion} initial={initial}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
