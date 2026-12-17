'use client';

import type { ReactNode, RefObject } from 'react';
import {
  Menu as RACMenu,
  type MenuProps as RACMenuProps,
  Popover,
  type PopoverProps,
} from 'react-aria-components';
import { MenuItem, type MenuItemProps } from '@/components/system/Menu/Menu';
import menuStyles from '@/styles/system/Menu.module.css';
import styles from './FioraMenu.module.css';

export interface FioraMenuProps<T extends object> extends Omit<RACMenuProps<T>, 'className'> {
  placement?: PopoverProps['placement'];
  /** Standalone use (no MenuTrigger): anchor + open state. */
  triggerRef?: RefObject<Element | null>;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  width?: number;
}

/**
 * action-menu from MI System, with Fiora motion: fade + 4px rise,
 * in 120ms / out 80ms, no scale.
 */
export function FioraMenu<T extends object>({
  placement = 'top start',
  triggerRef,
  isOpen,
  onOpenChange,
  width = 180,
  ...props
}: FioraMenuProps<T>) {
  return (
    <Popover
      placement={placement}
      offset={8}
      triggerRef={triggerRef}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      className={`${menuStyles.popover} ${styles.popover}`}
      style={{ width }}
    >
      <RACMenu {...props} className={`${menuStyles.root} ${styles.menu}`} />
    </Popover>
  );
}

export function FioraMenuItem({
  icon,
  children,
  className,
  ...props
}: Omit<MenuItemProps, 'startContent'> & { icon?: ReactNode }) {
  return (
    <MenuItem
      {...props}
      startContent={icon}
      className={[styles.item, className].filter(Boolean).join(' ')}
    >
      {children}
    </MenuItem>
  );
}
