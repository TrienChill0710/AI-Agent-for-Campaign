'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { fioraTween, useFioraMotion } from '../motion';
import styles from './Collapsible.module.css';

export interface CollapsibleProps {
  open: boolean;
  children: ReactNode;
}

/** Fiora/Collapsible — folds the extra fields under a row open and shut. */
export function Collapsible({ open, children }: CollapsibleProps) {
  const { d } = useFioraMotion();
  return (
    <motion.div
      className={styles.root}
      initial={false}
      animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
      transition={fioraTween(d('base'))}
      aria-hidden={!open || undefined}
      inert={!open}
    >
      <div className={styles.inner}>{children}</div>
    </motion.div>
  );
}
