'use client';

import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { fioraSwapMotion, useFioraMotion } from '../motion';
import styles from './SwapIcon.module.css';

/** Glides between icons that share one cell (Copy → Check). */
export function SwapIcon({ swapKey, children }: { swapKey: string; children: ReactNode }) {
  const { reduce } = useFioraMotion();
  return (
    <span className={styles.stack}>
      <AnimatePresence initial={false} mode='sync'>
        <motion.span key={swapKey} className={styles.cell} {...fioraSwapMotion(reduce)}>
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
