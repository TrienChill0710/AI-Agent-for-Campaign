'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './CompletedAction.module.css';

export interface CompletedActionProps {
  children: ReactNode;
}

/** Fiora/Completed action — the quiet "Using …" line, right under the answer. */
export function CompletedAction({ children }: CompletedActionProps) {
  return (
    <p className={styles.root}>
      <Check size={12} aria-hidden='true' />
      <span>{children}</span>
    </p>
  );
}
