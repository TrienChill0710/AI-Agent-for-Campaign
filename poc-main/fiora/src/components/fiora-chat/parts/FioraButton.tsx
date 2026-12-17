'use client';

import Button, { type ButtonProps } from '@/components/system/Button/Button';
import type { ButtonRole } from '../engine/types';
import styles from './FioraButton.module.css';

/** Fiora pill button roles map onto the system Button's neutral variants. */
const VARIANT = { primary: 'fill', secondary: 'outline', ghost: 'ghost' } as const;

export interface FioraButtonProps extends Omit<ButtonProps, 'variant' | 'color' | 'size'> {
  /** primary = the decision the user is asked to make · secondary = next step (Apply, Undo, Retry) · ghost = skip / cancel */
  emphasis: ButtonRole;
}

export function FioraButton({ emphasis, className, ...props }: FioraButtonProps) {
  return (
    <Button
      {...props}
      variant={VARIANT[emphasis]}
      color='neutral'
      size='small'
      pressScale={false}
      className={[styles.button, styles[emphasis], className].filter(Boolean).join(' ')}
    />
  );
}
