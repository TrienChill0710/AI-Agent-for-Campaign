'use client';

import clsx from 'clsx';
import type React from 'react';

interface TitleProps {
  children: React.ReactNode;
  size?: 'lg' | 'md' | 'sm';
  className?: string;
}

export default function Title({ children, size = 'md', className }: TitleProps) {
  const sizeClass = {
    lg: 't30-semibold leading-[36px] tracking-[-1.2px]', // design-allow-arbitrary: legacy layout/styling
    md: 't24-semibold leading-[32px]', // design-allow-arbitrary: legacy layout/styling
    sm: 't16-medium leading-[24px]', // design-allow-arbitrary: legacy layout/styling
  }[size];

  return (
    <h2 className={clsx('text-(--content-neutral-strong)', sizeClass, className)}>{children}</h2>
  );
}
