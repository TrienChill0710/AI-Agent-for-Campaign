'use client';

import clsx from 'clsx';
import type React from 'react';
import type { Control, FieldValues, RegisterOptions } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import DatePicker from '@/components/system/DatePicker/DatePicker';

interface FormDateInputProps {
  placeholder?: string;
  disabled?: boolean;
  name: string;
  control?: Control<FieldValues>;
  rules?: RegisterOptions;
  label?: string;
  className?: string;
  showError?: boolean;
}

const FormDateInput: React.FC<FormDateInputProps> = ({
  name,
  control,
  rules,
  label,
  className,
  showError = true,
  disabled,
}) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <div className={clsx('w-full', className)}>
          <DatePicker
            label={label}
            isDisabled={disabled}
            value={field.value ?? null}
            onChange={field.onChange}
            isInvalid={!!fieldState?.error?.message}
            errorMessage={showError ? fieldState?.error?.message : undefined}
          />
        </div>
      )}
    />
  );
};
export default FormDateInput;
