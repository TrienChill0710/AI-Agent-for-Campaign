'use client';

import type { ReactNode } from 'react';
import type {
  PopoverProps,
  MenuItemProps as RACMenuItemProps,
  MenuProps as RACMenuProps,
  MenuTriggerProps as RACMenuTriggerProps,
  SectionProps,
  SeparatorProps,
} from 'react-aria-components';
import {
  Header,
  Popover,
  Menu as RACMenu,
  MenuItem as RACMenuItem,
  MenuSection as RACMenuSection,
  MenuTrigger as RACMenuTrigger,
  Separator as RACSeparator,
} from 'react-aria-components';
import Kbd from '@/components/system/Kbd/Kbd';
import styles from '@/styles/system/Menu.module.css';

// ════════════════════════════════════════════════════════════════════════
// Types
// ════════════════════════════════════════════════════════════════════════

export interface MenuTriggerProps extends RACMenuTriggerProps {
  children: ReactNode;
}

export interface MenuProps<T extends object> extends Omit<RACMenuProps<T>, 'className'> {
  className?: string;
  popoverClassName?: string;
  placement?: PopoverProps['placement'];
  offset?: number;
  crossOffset?: number;
}

export interface MenuItemProps extends Omit<RACMenuItemProps, 'className' | 'children'> {
  className?: string;
  children: ReactNode;
  description?: string;
  startContent?: ReactNode;
  endContent?: ReactNode;
  shortcut?: string[];
  variant?: 'default' | 'danger';
}

export interface MenuSectionProps<T extends object>
  extends Omit<SectionProps<T>, 'className' | 'children'> {
  title?: string;
  className?: string;
  children: ReactNode;
}

export interface MenuSeparatorProps extends Omit<SeparatorProps, 'className'> {
  className?: string;
}

// ════════════════════════════════════════════════════════════════════════
// MenuTrigger — pass-through
// ════════════════════════════════════════════════════════════════════════

export function MenuTrigger(props: MenuTriggerProps) {
  return <RACMenuTrigger {...props} />;
}

// ════════════════════════════════════════════════════════════════════════
// Menu
// ════════════════════════════════════════════════════════════════════════

export default function Menu<T extends object>({
  className,
  popoverClassName,
  placement = 'bottom start',
  offset,
  crossOffset,
  ...props
}: MenuProps<T>) {
  return (
    <Popover
      offset={offset}
      crossOffset={crossOffset}
      className={[styles.popover, popoverClassName].filter(Boolean).join(' ')}
      placement={placement}
    >
      <RACMenu {...props} className={[styles.root, className].filter(Boolean).join(' ')} />
    </Popover>
  );
}

// ════════════════════════════════════════════════════════════════════════
// MenuItem
// ════════════════════════════════════════════════════════════════════════

export function MenuItem({
  className,
  children,
  description,
  startContent,
  endContent,
  shortcut,
  variant = 'default',
  ...props
}: MenuItemProps) {
  return (
    <RACMenuItem
      {...props}
      className={[styles.item, variant === 'danger' && styles.danger, className]
        .filter(Boolean)
        .join(' ')}
    >
      {startContent && <span className={styles.startContent}>{startContent}</span>}
      <span className={styles.itemContent}>
        <span className={styles.label}>{children}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      {shortcut && <Kbd keys={shortcut} className={styles.shortcut} />}
      {endContent && <span className={styles.endContent}>{endContent}</span>}
    </RACMenuItem>
  );
}

// ════════════════════════════════════════════════════════════════════════
// MenuSection
// ════════════════════════════════════════════════════════════════════════

export function MenuSection<T extends object>({
  title,
  className,
  children,
  ...props
}: MenuSectionProps<T>) {
  return (
    <RACMenuSection {...props} className={[styles.section, className].filter(Boolean).join(' ')}>
      {title && <Header className={styles.sectionHeader}>{title}</Header>}
      {children}
    </RACMenuSection>
  );
}

// ════════════════════════════════════════════════════════════════════════
// MenuSeparator
// ════════════════════════════════════════════════════════════════════════

export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return (
    <RACSeparator {...props} className={[styles.separator, className].filter(Boolean).join(' ')} />
  );
}
