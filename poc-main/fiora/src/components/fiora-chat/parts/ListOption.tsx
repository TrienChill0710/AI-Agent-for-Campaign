'use client';

import { Check } from 'lucide-react';
import styles from './ListOption.module.css';

export interface ListOptionProps {
  label: string;
  meta?: string;
  kind?: 'checkbox' | 'radio';
  name?: string;
  checked?: boolean;
  isDisabled?: boolean;
  onChange?: (checked: boolean) => void;
}

/** Fiora/List option — one candidate (a layer, a file) with a radio or checkbox. */
export function ListOption({
  label,
  meta,
  kind = 'checkbox',
  name,
  checked,
  isDisabled,
  onChange,
}: ListOptionProps) {
  return (
    <label className={styles.root} data-disabled={isDisabled || undefined}>
      <input
        type={kind}
        className={styles.input}
        name={name}
        checked={checked}
        disabled={isDisabled}
        onChange={(event) => onChange?.(event.currentTarget.checked)}
      />
      <span className={styles.mark} data-kind={kind} aria-hidden='true'>
        {kind === 'checkbox' && <Check size={10} strokeWidth={3} />}
      </span>
      <span className={styles.label}>{label}</span>
      {meta && <small className={styles.meta}>{meta}</small>}
    </label>
  );
}
