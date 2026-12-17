'use client';

import type { DateValue, DateFieldProps as RACDateFieldProps } from 'react-aria-components';
import {
  DateInput,
  DateSegment,
  FieldError,
  Label,
  DateField as RACDateField,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/DateField.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface DateFieldProps<T extends DateValue>
  extends Omit<RACDateFieldProps<T>, 'className'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
}

// ── Component ──────────────────────────────────────────────────────────
export default function DateField<T extends DateValue>({
  label,
  description,
  errorMessage,
  className,
  ...props
}: DateFieldProps<T>) {
  return (
    <RACDateField {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <DateInput className={styles.fieldWrap}>
        {(segment) => <DateSegment segment={segment} className={styles.segment} />}
      </DateInput>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
    </RACDateField>
  );
}
