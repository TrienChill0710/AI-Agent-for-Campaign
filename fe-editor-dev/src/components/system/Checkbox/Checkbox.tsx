'use client';

import { Check, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import type {
  CheckboxGroupProps as RACCheckboxGroupProps,
  CheckboxProps as RACCheckboxProps,
} from 'react-aria-components';
import {
  FieldError,
  Label,
  Checkbox as RACCheckbox,
  CheckboxGroup as RACCheckboxGroup,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/Checkbox.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export type CheckboxSize = 'default' | 'large';

export interface CheckboxProps extends Omit<RACCheckboxProps, 'className' | 'children'> {
  children?: ReactNode;
  size?: CheckboxSize;
  className?: string;
  contentClassName?: string;
  boxClassName?: string;
}

export interface CheckboxGroupProps extends Omit<RACCheckboxGroupProps, 'className' | 'children'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
  children: ReactNode;
}

// ── Checkbox ───────────────────────────────────────────────────────────
export default function Checkbox({
  children,
  size = 'default',
  className,
  contentClassName,
  boxClassName,
  ...props
}: CheckboxProps) {
  const iconSize = size === 'large' ? 16 : 12;

  return (
    <RACCheckbox
      {...props}
      className={[styles.checkbox, size === 'large' ? styles.large : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      {({ isSelected, isIndeterminate }) => (
        <>
          <span className={[styles.box, boxClassName].filter(Boolean).join(' ')}>
            {isIndeterminate ? (
              <Minus size={iconSize} className={styles.icon} style={{ display: 'block' }} />
            ) : isSelected ? (
              <Check size={iconSize} className={styles.icon} style={{ display: 'block' }} />
            ) : null}
          </span>
          {children && <span className={contentClassName}>{children}</span>}
        </>
      )}
    </RACCheckbox>
  );
}

// ── CheckboxGroup ──────────────────────────────────────────────────────
export function CheckboxGroup({
  label,
  description,
  errorMessage,
  className,
  children,
  ...props
}: CheckboxGroupProps) {
  return (
    <RACCheckboxGroup {...props} className={[styles.group, className].filter(Boolean).join(' ')}>
      {label && <Label className={styles.label}>{label}</Label>}
      <div className={styles.options}>{children}</div>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
    </RACCheckboxGroup>
  );
}
