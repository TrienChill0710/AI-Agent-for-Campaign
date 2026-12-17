'use client';

import type { ReactNode } from 'react';
import type { ButtonProps } from 'react-aria-components';
import { Button } from 'react-aria-components';
import Tooltip, { type TooltipPlacement } from '@/components/system/Tooltip/Tooltip';
import styles from '@/styles/system/IconButton.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export type IconButtonSize = '48' | '40' | '32' | '24' | '16';

export interface IconButtonProps extends Omit<ButtonProps, 'className' | 'children'> {
  icon: ReactNode;
  size?: IconButtonSize;
  tooltip?: string;
  tooltipPlacement?: TooltipPlacement;
  className?: string;
}

// ── Icon sizes per container size ──────────────────────────────────────
const ICON_SIZES: Record<IconButtonSize, number> = {
  '48': 24,
  '40': 24,
  '32': 16,
  '24': 16,
  '16': 12,
};

// ── Component ──────────────────────────────────────────────────────────
export default function IconButton({
  icon,
  size = '32',
  tooltip,
  tooltipPlacement = 'bottom',
  className,
  ...props
}: IconButtonProps) {
  const button = (
    <Button
      {...props}
      className={[styles.root, styles[`size${size}`], className].filter(Boolean).join(' ')}
      aria-label={props['aria-label'] ?? tooltip}
    >
      <span className={styles.icon} style={{ width: ICON_SIZES[size], height: ICON_SIZES[size] }}>
        {icon}
      </span>
    </Button>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} placement={tooltipPlacement}>
        {button}
      </Tooltip>
    );
  }

  return button;
}
