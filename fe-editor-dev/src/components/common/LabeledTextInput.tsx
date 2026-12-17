'use client';

import type React from 'react';

interface LabeledTextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  maxLength?: number;
  'aria-label'?: string;
}

export const LabeledTextInput: React.FC<LabeledTextInputProps> = ({
  value,
  onChange,
  placeholder,
  disabled = false,
  className = '',
  maxLength,
  'aria-label': ariaLabel,
}) => (
  <div
    className={`flex items-center gap-1 flex-1 border rounded-xl px-1.75 py-2.25 transition-[border-color,box-shadow] duration-200 border-(--border-neutral-light) [&:hover:not(:focus-within)]:border-(--border-primary-light-hover) focus-within:border-(--border-primary-light-selected) focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--border-primary-light-selected)_20%,transparent)] ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`} // design-allow-arbitrary: legacy focus-ring shadow
  >
    <input
      type='text'
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      className='w-full text-xs font-normal text-(--content-neutral-strong) bg-transparent focus:outline-none leading-4'
    />
  </div>
);
