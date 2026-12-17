'use client';

import { Check, Minus } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Indeterminate look (some, not all, selected). */
  mixed?: boolean;
}

/** Fiora/Checkbox — a native checkbox with the Fiora mark on top. */
export function Checkbox({ mixed = false, className, ...props }: CheckboxProps) {
  return (
    <span className={[styles.root, className].filter(Boolean).join(' ')}>
      <input
        type='checkbox'
        className={styles.input}
        aria-checked={mixed ? 'mixed' : undefined}
        {...props}
      />
      <span className={styles.box} data-mixed={mixed || undefined} aria-hidden='true'>
        {mixed ? <Minus size={10} strokeWidth={3} /> : <Check size={10} strokeWidth={3} />}
      </span>
    </span>
  );
}
