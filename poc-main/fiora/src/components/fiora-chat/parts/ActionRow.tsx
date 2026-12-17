'use client';

import type { ReactNode } from 'react';
import styles from './ActionRow.module.css';

export interface ActionRowProps {
  children: ReactNode;
}

/** Fiora/Action row — the buttons that answer a reply, 8px apart. */
export function ActionRow({ children }: ActionRowProps) {
  return <div className={styles.root}>{children}</div>;
}
