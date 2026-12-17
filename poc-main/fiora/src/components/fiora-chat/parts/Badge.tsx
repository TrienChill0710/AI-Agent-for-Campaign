import type { ReactNode } from 'react';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'warning' | 'danger';

/**
 * Fiora/Badge — a status label. neutral: score ("96%"), "Font match";
 * warning: "Needs review", "Duplicate"; danger: errors ("Locked").
 */
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={styles.root} data-tone={tone}>
      {children}
    </span>
  );
}
