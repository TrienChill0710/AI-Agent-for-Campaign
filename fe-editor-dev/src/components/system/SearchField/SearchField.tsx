import { Search, CircleX } from 'lucide-react';
import type { SearchFieldProps as RACSearchFieldProps } from 'react-aria-components';
import {
  FieldError,
  Group,
  Input,
  Label,
  SearchField as RACSearchField,
  Text,
} from 'react-aria-components';
import IconButton from '@/components/system/IconButton/IconButton';
import styles from '@/styles/system/SearchField.module.css';

export interface SearchFieldProps extends Omit<RACSearchFieldProps, 'className'> {
  placeholder?: string;
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
  size?: 'medium' | 'small';
}

export default function SearchField({
  placeholder = 'Search...',
  label,
  description,
  errorMessage,
  className,
  size = 'medium',
  ...props
}: SearchFieldProps) {
  const ariaLabel =
    props['aria-label'] ?? (!label && !props['aria-labelledby'] ? placeholder : undefined);
  return (
    <RACSearchField
      {...props}
      aria-label={ariaLabel}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <Group
        className={[styles.inputWrap, size === 'small' && styles.small].filter(Boolean).join(' ')}
      >
        <Search size={16} className={styles.searchIcon} aria-hidden='true' />
        <Input className={styles.input} placeholder={placeholder} />
        <IconButton
          icon={<CircleX />}
          size='16'
          aria-label='Clear search'
          className={styles.clearBtn}
          slot='clear'
        />
      </Group>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
    </RACSearchField>
  );
}
