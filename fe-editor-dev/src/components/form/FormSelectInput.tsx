import clsx from 'clsx';
import type React from 'react';
import type { Key } from 'react-aria-components';
import type { Control, RegisterOptions } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import Select, { SelectItem } from '@/components/system/Select/Select';

interface SelectOption {
  label: string;
  value: string | number;
}

interface FormSelectInputProps {
  placeholder?: string;
  disabled?: boolean;
  name: string;
  control?: Control<any>;
  rules?: RegisterOptions;
  label?: string;
  className?: string;
  defaultValue?: string | number;
  showError?: boolean;
  helpText?: React.ReactNode;
  options?: SelectOption[];
}

const FormSelectInput: React.FC<FormSelectInputProps> = ({
  placeholder,
  disabled,
  name,
  control,
  rules,
  label,
  className,
  defaultValue,
  showError = true,
  helpText,
  options = [],
}) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue}
      render={({ field, fieldState }) => (
        <div className={clsx('w-full', className)}>
          <Select
            label={label}
            placeholder={placeholder}
            isDisabled={disabled}
            selectedKey={field.value ?? null}
            onSelectionChange={(key: Key | null) => field.onChange(key)}
            isInvalid={!!fieldState?.error?.message}
            errorMessage={showError ? fieldState?.error?.message : undefined}
          >
            {options.map((opt) => (
              <SelectItem key={opt.value} id={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </Select>
          {!!helpText && <div className='mt-1'>{helpText}</div>}
        </div>
      )}
    />
  );
};
export default FormSelectInput;
