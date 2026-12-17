import type { ReactNode } from 'react';
import type { TextFieldProps as RACTextFieldProps } from 'react-aria-components';
import {
  FieldError,
  Group,
  Input,
  Label,
  TextField as RACTextField,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/TextField.module.css';

export type TextFieldSize = 'small' | 'medium' | 'xs';

export interface TextFieldProps extends Omit<RACTextFieldProps, 'className'> {
  label?: string;
  placeholder?: string;
  description?: string;
  errorMessage?:
    | string
    | ((validation: { isInvalid: boolean; validationErrors: string[] }) => string);
  size?: TextFieldSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
}

export default function TextField({
  label,
  placeholder = 'Placeholder',
  description,
  errorMessage,
  size = 'small',
  leftIcon,
  rightIcon,
  className,
  ...props
}: TextFieldProps) {
  const sizeClass = size === 'medium' ? styles.medium : size === 'xs' ? styles.xs : styles.small;

  return (
    <RACTextField
      {...props}
      className={[styles.root, sizeClass, className].filter(Boolean).join(' ')}
    >
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <Group className={styles.fieldWrap}>
        {leftIcon && <span className={styles.icon}>{leftIcon}</span>}
        <Input className={styles.input} placeholder={placeholder} />
        {rightIcon && <span className={styles.icon}>{rightIcon}</span>}
      </Group>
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
