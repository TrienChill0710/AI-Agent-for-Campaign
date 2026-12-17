'use client';

import type React from 'react';

interface SubtitleProps {
  children: React.ReactNode;
  className?: string;
}

export default function Subtitle({ children, className }: SubtitleProps) {
  return (
    <span
      className={
        /* design-allow-arbitrary: legacy layout/styling */ `t16-medium leading-6 tracking-[-4%] text-(--content-neutral-medium) ${className}`
      }
    >
      {children}
    </span>
  );
}
