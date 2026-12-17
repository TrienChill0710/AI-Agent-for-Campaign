'use client';

import { ChevronRight } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import type { BreadcrumbsProps as RACBreadcrumbsProps } from 'react-aria-components';
import {
  Link,
  Breadcrumb as RACBreadcrumb,
  Breadcrumbs as RACBreadcrumbs,
} from 'react-aria-components';
import styles from '@/styles/system/Breadcrumbs.module.css';

// ── Breadcrumbs ────────────────────────────────────────────────────────
export interface BreadcrumbsProps<T extends object>
  extends Omit<RACBreadcrumbsProps<T>, 'className' | 'children'> {
  children: ReactNode;
  separator?: ReactNode;
  className?: string;
}

export function Breadcrumbs<T extends object>({
  children,
  separator,
  className,
  ...props
}: BreadcrumbsProps<T>) {
  return (
    <RACBreadcrumbs
      {...props}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{ '--separator': 'none' } as React.CSSProperties}
    >
      {children}
    </RACBreadcrumbs>
  );
}

// ── Breadcrumb Item ────────────────────────────────────────────────────
export interface BreadcrumbItemProps {
  href?: string;
  children: ReactNode;
  separator?: ReactNode;
  className?: string;
  isDisabled?: boolean;
  onClick?: ComponentProps<typeof Link>['onClick'];
}

export function BreadcrumbItem({
  href,
  children,
  separator,
  className,
  isDisabled,
  onClick,
}: BreadcrumbItemProps) {
  return (
    <RACBreadcrumb
      className={[styles.item, isDisabled && styles.disabled, className].filter(Boolean).join(' ')}
    >
      <Link
        href={isDisabled ? undefined : href}
        className={styles.link}
        aria-disabled={isDisabled || undefined}
        onClick={onClick}
      >
        {children}
      </Link>
      <span className={styles.separator} aria-hidden='true'>
        {separator ?? <ChevronRight size={14} />}
      </span>
    </RACBreadcrumb>
  );
}

export default Breadcrumbs;
