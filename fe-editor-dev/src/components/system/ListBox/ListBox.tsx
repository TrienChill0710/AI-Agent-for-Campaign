'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import type {
  ListBoxItemProps as RACListBoxItemProps,
  ListBoxProps as RACListBoxProps,
  SectionProps,
} from 'react-aria-components';
import {
  Header,
  ListBox as RACListBox,
  ListBoxItem as RACListBoxItem,
  ListBoxSection as RACListBoxSection,
} from 'react-aria-components';
import styles from '@/styles/system/ListBox.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface ListBoxProps<T extends object> extends Omit<RACListBoxProps<T>, 'className'> {
  className?: string;
}

export interface ListBoxItemProps extends Omit<RACListBoxItemProps, 'className' | 'children'> {
  className?: string;
  children: ReactNode;
}

export interface ListBoxSectionProps<T extends object>
  extends Omit<SectionProps<T>, 'className' | 'children'> {
  title?: string;
  className?: string;
  children: ReactNode;
}

// ── ListBox ────────────────────────────────────────────────────────────
export default function ListBox<T extends object>({ className, ...props }: ListBoxProps<T>) {
  return <RACListBox {...props} className={[styles.root, className].filter(Boolean).join(' ')} />;
}

// ── ListBoxItem ────────────────────────────────────────────────────────
export function ListBoxItem({ className, children, ...props }: ListBoxItemProps) {
  return (
    <RACListBoxItem {...props} className={[styles.item, className].filter(Boolean).join(' ')}>
      {({ isSelected }) => (
        <>
          <span className={styles.itemContent}>{children}</span>
          {isSelected && <Check size={16} className={styles.checkIcon} />}
        </>
      )}
    </RACListBoxItem>
  );
}

// ── ListBoxSection ─────────────────────────────────────────────────────
export function ListBoxSection<T extends object>({
  title,
  className,
  children,
  ...props
}: ListBoxSectionProps<T>) {
  return (
    <RACListBoxSection {...props} className={[styles.section, className].filter(Boolean).join(' ')}>
      {title && <Header className={styles.sectionHeader}>{title}</Header>}
      {children}
    </RACListBoxSection>
  );
}
