'use client';

import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';
import styles from './SelectField.module.css';

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  className?: string;
}

/** Fiora/Select — the small native select used in review fields. */
export function SelectField({ className, children, ...props }: SelectFieldProps) {
  return (
    <span className={[styles.root, className].filter(Boolean).join(' ')}>
      <select className={styles.select} {...props}>
        {children}
      </select>
      <ChevronDown size={14} className={styles.icon} aria-hidden='true' />
    </span>
  );
}
