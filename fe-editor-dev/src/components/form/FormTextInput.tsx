import clsx from 'clsx';
import type React from 'react';
import type { ReactNode } from 'react';
import type { RegisterOptions } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import TextField from '@/components/system/TextField/TextField';

interface FormTextInputProps {
  placeholder?: string;
  disabled?: boolean;
  name: string;
  control?: any;
  rules?: RegisterOptions;
  label?: ReactNode;
  className?: string;
  defaultValue?: string;
  showError?: boolean;
  type?: string;
  autoComplete?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const FormTextInput: React.FC<FormTextInputProps> = ({
  placeholder,
  disabled,
  name,
  control,
  rules,
  label,
  className,
  defaultValue,
  showError = true,
  type,
  autoComplete,
  leftIcon,
  rightIcon,
}) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <div className={clsx('w-full', className)}>
          <TextField
            label={typeof label === 'string' ? label : undefined}
            placeholder={placeholder}
            isDisabled={disabled}
            name={name}
            autoComplete={autoComplete}
            value={field.value ?? ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isInvalid={!!fieldState?.error?.message}
            errorMessage={showError ? fieldState?.error?.message : undefined}
            type={type}
            leftIcon={leftIcon}
            rightIcon={rightIcon}
          />
          {label && typeof label !== 'string' && (
            <div className='t14-regular text-(--content-neutral-strong) pb-2'>{label}</div>
          )}
        </div>
      )}
    />
  );
};
export default FormTextInput;
