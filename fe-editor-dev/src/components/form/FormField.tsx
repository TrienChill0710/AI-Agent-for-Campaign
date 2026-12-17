'use client';

import clsx from 'clsx';
import type React from 'react';

interface FormFieldProps {
  children: React.ReactNode;
  label?: React.ReactNode;
  error?: string;
  helpText?: React.ReactNode;
  required?: boolean;
  className?: string;
}

export default function FormField({
  children,
  label,
  error,
  helpText,
  required = false,
  className,
}: FormFieldProps) {
  return (
    <div className={clsx('w-full', className)}>
      {label && (
        <label className='text-(--content-neutral-strong) t-legacy-label-15 pb-2 block'>
          {label}
          {required && <span className='text-(--content-danger-default) ml-1'>*</span>}
        </label>
      )}

      {children}

      {error && <p className='text-(--content-danger-default) t12-semibold mt-1'>{error}</p>}

      {helpText && !error && (
        <div className='text-(--content-neutral-medium) t12-regular mt-1'>{helpText}</div>
      )}
    </div>
  );
}
