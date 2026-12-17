import clsx from 'clsx';
import type React from 'react';
import type { Control, FieldValues, RegisterOptions } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import Checkbox from '@/components/system/Checkbox/Checkbox';

interface FormCheckboxInputProps {
  name: string;
  control?: Control<FieldValues>;
  rules?: RegisterOptions;
  label?: string;
  className?: string;
  showError?: boolean;
}

const FormCheckboxInput: React.FC<FormCheckboxInputProps> = ({
  name,
  control,
  rules,
  label,
  className,
  showError = true,
}) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <div className={clsx('w-full', className)}>
          <Checkbox isSelected={!!field.value} onChange={field.onChange}>
            {label && <span className='t14-regular text-(--content-neutral-strong)'>{label}</span>}
          </Checkbox>
          {showError && !!fieldState?.error?.message && (
            <p className='text-left t12-semibold text-(--content-danger-default)'>
              {fieldState?.error?.message}
            </p>
          )}
        </div>
      )}
    />
  );
};

export default FormCheckboxInput;
