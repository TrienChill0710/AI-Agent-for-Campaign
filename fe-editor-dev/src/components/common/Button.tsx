'use client';

import clsx from 'clsx';
import type React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-(--content-primary-default) hover:bg-(--background-primary-hover) text-white',
  secondary:
    'bg-(--background-neutral-medium) hover:bg-(--background-neutral-light) text-(--content-neutral-strong)',
  outline:
    'border border-(--border-neutral-light) hover:bg-(--background-neutral-light) text-(--content-neutral-strong) bg-(--background-common-surface)',
  ghost: 'hover:bg-(--background-neutral-light) text-(--content-neutral-strong) bg-transparent',
  danger: 'bg-(--content-danger-default) hover:bg-red-600 text-white',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-4 py-2.5 text-[14px] rounded-xl', // design-allow-arbitrary: legacy Button — 14/24 sized with leading-6 below
  md: 'px-4 py-2 text-[16px] rounded-xl', // design-allow-arbitrary: legacy Button — 16/24 sized
  lg: 'px-6 py-3 text-[16px] rounded-full', // design-allow-arbitrary: legacy Button — 16/24 sized
};

export default function Button({
  children,
  variant = 'primary',
  size = 'lg',
  icon,
  iconPosition = 'left',
  loading = false,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-bold leading-6 tracking-[0.25px] cursor-pointer transition-colors duration-200', // design-allow-arbitrary: legacy Button tracking 0.25px
        variantStyles[variant],
        sizeStyles[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className='animate-spin'>⏳</span>
      ) : (
        <>
          {iconPosition === 'left' && icon}
          {children}
          {iconPosition === 'right' && icon}
        </>
      )}
    </button>
  );
}
