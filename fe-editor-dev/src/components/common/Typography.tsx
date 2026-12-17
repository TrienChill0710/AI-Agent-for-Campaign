'use client';

import clsx from 'clsx';
import type React from 'react';
import type { JSX } from 'react';

type TypographyVariant = 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
type TypographyColor = 'foreground' | 'muted' | 'subtle' | 'accent' | 'error' | 'success';

interface TypographyProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  color?: TypographyColor;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

const variantStyles: Record<TypographyVariant, string> = {
  h1: 'text-[32px] font-bold leading-[40px] tracking-[-1.28px]', // design-allow-arbitrary: legacy h1 uses 32/40 outside the t-scale
  h2: 't24-semibold',
  h3: 't16-medium',
  body: 't16-regular',
  caption: 't14-regular',
  label: 'text-[15px] font-medium leading-[22px]', // design-allow-arbitrary: legacy 15/22 outside the t-scale
};

const colorStyles: Record<TypographyColor, string> = {
  foreground: 'text-(--content-neutral-strong)',
  muted: 'text-(--content-neutral-medium)',
  subtle: 'text-(--content-neutral-light)',
  accent: 'text-(--content-primary-default)',
  error: 'text-(--content-danger-default)',
  success: 'text-(--content-success-default)',
};

const defaultElements: Record<TypographyVariant, keyof JSX.IntrinsicElements> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  body: 'p',
  caption: 'span',
  label: 'label',
};

export default function Typography({
  children,
  variant = 'body',
  color = 'foreground',
  className,
  as,
}: TypographyProps) {
  const Component = (as || defaultElements[variant]) as React.ElementType;

  return (
    <Component className={clsx(variantStyles[variant], colorStyles[color], className)}>
      {children}
    </Component>
  );
}
