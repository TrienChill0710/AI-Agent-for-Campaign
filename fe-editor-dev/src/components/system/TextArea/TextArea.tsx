'use client';

import type { TextFieldProps as RACTextFieldProps } from 'react-aria-components';
import {
  FieldError,
  Label,
  TextArea as RACTextArea,
  TextField as RACTextField,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/TextArea.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface TextAreaProps extends Omit<RACTextFieldProps, 'className'> {
  label?: string;
  placeholder?: string;
  description?: string;
  errorMessage?:
    | string
    | ((validation: { isInvalid: boolean; validationErrors: string[] }) => string);
  rows?: number;
  resize?: 'none' | 'vertical' | 'both';
  className?: string;
  textareaClassName?: string;
}

// ── Component ──────────────────────────────────────────────────────────
export default function TextArea({
  label,
  placeholder = 'Placeholder',
  description,
  errorMessage,
  rows = 3,
  resize = 'vertical',
  className,
  textareaClassName,
  ...props
}: TextAreaProps) {
  return (
    <RACTextField {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <RACTextArea
        className={[styles.textarea, textareaClassName].filter(Boolean).join(' ')}
        placeholder={placeholder}
        rows={rows}
        style={{ resize }}
      />
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>
        {typeof errorMessage === 'string' ? errorMessage : undefined}
      </FieldError>
    </RACTextField>
  );
}
