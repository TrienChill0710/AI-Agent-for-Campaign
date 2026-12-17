import clsx from 'clsx';
import type React from 'react';
import { type Control, Controller, type FieldValues, type RegisterOptions } from 'react-hook-form';
import Checkbox, { CheckboxGroup } from '@/components/system/Checkbox/Checkbox';

interface FormCheckboxGroupProps {
  name: string;
  control?: Control<FieldValues>;
  rules?: RegisterOptions;
  label?: string;
  className?: string;
  showError?: boolean;
  options: Array<{ label: string | React.ReactNode; value: string | number }>;
}

const FormCheckboxGroup = ({
  name,
  control,
  rules,
  label,
  className,
  showError = true,
  options,
}: FormCheckboxGroupProps) => {
  return (
    <div>
      {!!label && <p className='t14-regular text-(--content-neutral-strong)'>{label}</p>}
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field, fieldState }) => (
          <div className={clsx('w-full', className)}>
            <CheckboxGroup value={field.value ?? []} onChange={field.onChange}>
              {options.map((opt) => (
                <Checkbox key={String(opt.value)} value={String(opt.value)}>
                  {opt.label}
                </Checkbox>
              ))}
            </CheckboxGroup>
            {showError && !!fieldState?.error?.message && (
              <p className='text-left t12-semibold text-(--content-danger-default)'>
                {fieldState?.error?.message}
              </p>
            )}
          </div>
        )}
      />
    </div>
  );
};

export default FormCheckboxGroup;
