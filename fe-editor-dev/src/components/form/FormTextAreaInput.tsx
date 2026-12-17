import clsx from 'clsx';
import type React from 'react';
import type { RegisterOptions } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import TextArea from '@/components/system/TextArea/TextArea';

interface FormTextAreaInputProps {
  placeholder?: string;
  disabled?: boolean;
  name: string;
  control?: any;
  rules?: RegisterOptions;
  label?: string;
  className?: string;
  defaultValue?: string;
  showError?: boolean;
  rows?: number;
}

const FormTextAreaInput: React.FC<FormTextAreaInputProps> = ({
  placeholder,
  disabled,
  name,
  control,
  rules,
  label,
  className,
  defaultValue,
  showError = true,
  rows,
}) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <div className={clsx('w-full', className)}>
          <TextArea
            label={label}
            placeholder={placeholder}
            isDisabled={disabled}
            value={field.value ?? ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isInvalid={!!fieldState?.error?.message}
            errorMessage={showError ? fieldState?.error?.message : undefined}
            rows={rows}
          />
        </div>
      )}
    />
  );
};
export default FormTextAreaInput;
