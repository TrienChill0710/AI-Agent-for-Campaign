'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FioraIconButton } from './FioraIconButton';
import styles from './VersionSwitcher.module.css';

export interface VersionSwitcherProps {
  /** Zero-based index of the shown version. */
  index: number;
  total: number;
  onChange?: (index: number) => void;
}

/** Fiora/Version switcher — step between the answers a turn produced. */
export function VersionSwitcher({ index, total, onChange }: VersionSwitcherProps) {
  return (
    <div className={styles.root}>
      <FioraIconButton
        aria-label='Previous version'
        isDisabled={index <= 0}
        onPress={() => onChange?.(index - 1)}
      >
        <ChevronLeft size={16} aria-hidden='true' />
      </FioraIconButton>
      <span className={styles.label}>
        <span className={styles.sr}>Version </span>
        {index + 1} / {total}
      </span>
      <FioraIconButton
        aria-label='Next version'
        isDisabled={index >= total - 1}
        onPress={() => onChange?.(index + 1)}
      >
        <ChevronRight size={16} aria-hidden='true' />
      </FioraIconButton>
    </div>
  );
}
