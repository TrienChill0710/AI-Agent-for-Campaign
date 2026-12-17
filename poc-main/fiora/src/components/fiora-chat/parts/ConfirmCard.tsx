'use client';

import type { ReactNode } from 'react';
import styles from './ConfirmCard.module.css';

export interface ConfirmCardProps {
  title: string;
  children: ReactNode;
  /** The buttons that answer it, usually an `ActionRow`. */
  actions: ReactNode;
}

/** Fiora/Confirm card — a stop or confirm asked right in the thread. */
export function ConfirmCard({ title, children, actions }: ConfirmCardProps) {
  return (
    <section className={styles.root} aria-label={title}>
      <strong className={styles.title}>{title}</strong>
      <p className={styles.body}>{children}</p>
      <div className={styles.actions}>{actions}</div>
    </section>
  );
}
