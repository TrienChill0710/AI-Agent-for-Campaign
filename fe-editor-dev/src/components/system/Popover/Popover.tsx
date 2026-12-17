'use client';

import type { ReactNode } from 'react';
import type {
  OverlayArrowProps as RACOverlayArrowProps,
  PopoverProps as RACPopoverProps,
} from 'react-aria-components';
import {
  DialogTrigger,
  OverlayArrow as RACOverlayArrow,
  Popover as RACPopover,
} from 'react-aria-components';
import styles from '@/styles/system/Popover.module.css';

export interface PopoverProps extends Omit<RACPopoverProps, 'className'> {
  children: RACPopoverProps['children'];
  className?: string;
}

export interface PopoverArrowProps extends Omit<RACOverlayArrowProps, 'className' | 'children'> {
  className?: string;
  children?: ReactNode;
}

export default function Popover({ className, children, ...props }: PopoverProps) {
  return (
    <RACPopover {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {children}
    </RACPopover>
  );
}

export function PopoverArrow({ className, children, ...props }: PopoverArrowProps) {
  return (
    <RACOverlayArrow {...props} className={[styles.arrow, className].filter(Boolean).join(' ')}>
      {children ?? (
        <svg width='12' height='12' viewBox='0 0 12 12' aria-hidden='true'>
          <path d='M6 1L11 6H1L6 1Z' />
        </svg>
      )}
    </RACOverlayArrow>
  );
}

export { DialogTrigger as PopoverTrigger };
