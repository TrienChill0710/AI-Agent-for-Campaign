'use client';

import type { ReactNode } from 'react';
import type {
  RadioGroupProps as RACRadioGroupProps,
  RadioProps as RACRadioProps,
} from 'react-aria-components';
import {
  FieldError,
  Label,
  Radio as RACRadio,
  RadioGroup as RACRadioGroup,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/RadioGroup.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface RadioGroupProps extends Omit<RACRadioGroupProps, 'className' | 'children'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
  children: ReactNode;
}

export interface RadioProps extends Omit<RACRadioProps, 'className' | 'children'> {
  className?: string;
  children: ReactNode;
}

// ── RadioGroup ─────────────────────────────────────────────────────────
export default function RadioGroup({
  label,
  description,
  errorMessage,
  className,
  children,
  ...props
}: RadioGroupProps) {
  return (
    <RACRadioGroup {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <div className={styles.options}>{children}</div>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
    </RACRadioGroup>
  );
}

// ── Radio ──────────────────────────────────────────────────────────────
export function Radio({ className, children, ...props }: RadioProps) {
  return (
    <RACRadio {...props} className={[styles.radio, className].filter(Boolean).join(' ')}>
      <span className={styles.indicator} />
      <span className={styles.radioLabel}>{children}</span>
    </RACRadio>
  );
}
