import clsx from 'clsx';
import { type Control, Controller, type RegisterOptions } from 'react-hook-form';
import RadioGroup, { Radio } from '@/components/system/RadioGroup/RadioGroup';

interface TypeFormRadio {
  options: Array<{ label: string; value: string | number }>;
  control: Control<any>;
  label: string;
  className?: string;
  name: string;
  rules?: RegisterOptions;
  showError?: boolean;
}

const FormRadioInput = ({
  options,
  control,
  label,
  className,
  name,
  rules,
  showError = true,
}: TypeFormRadio) => {
  return (
    <div>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field, fieldState }) => (
          <div className={clsx('w-full', className)}>
            <RadioGroup label={label} value={String(field.value ?? '')} onChange={field.onChange}>
              {options.map((option) => (
                <Radio value={String(option.value)} key={`radio-${option.label}`}>
                  {option.label}
                </Radio>
              ))}
            </RadioGroup>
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

export default FormRadioInput;
