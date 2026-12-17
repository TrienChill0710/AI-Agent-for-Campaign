import type { TimeFieldProps as RACTimeFieldProps, TimeValue } from 'react-aria-components';
import {
  DateInput,
  DateSegment,
  FieldError,
  Label,
  TimeField as RACTimeField,
  Text,
} from 'react-aria-components';
import styles from '@/styles/system/TimeField.module.css';

export interface TimeFieldProps<T extends TimeValue>
  extends Omit<RACTimeFieldProps<T>, 'className'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
}

export default function TimeField<T extends TimeValue>({
  label,
  description,
  errorMessage,
  className,
  ...props
}: TimeFieldProps<T>) {
  return (
    <RACTimeField {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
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
    </RACTimeField>
  );
}
