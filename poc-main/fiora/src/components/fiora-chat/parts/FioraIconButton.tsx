'use client';

import type { ReactNode } from 'react';
import { Button, type ButtonProps } from 'react-aria-components';
import styles from './FioraIconButton.module.css';

export interface FioraIconButtonProps extends Omit<ButtonProps, 'className' | 'children'> {
  'aria-label': string;
  children: ReactNode;
  active?: boolean;
  className?: string;
}

/** Fiora/Icon button — quiet 16px icon with a state layer (copy, feedback, retry). */
export function FioraIconButton({ active, className, children, ...props }: FioraIconButtonProps) {
  return (
    <Button
      {...props}
      data-active={active || undefined}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {children}
    </Button>
  );
}
