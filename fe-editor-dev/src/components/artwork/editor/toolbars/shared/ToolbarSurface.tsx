'use client';

import type React from 'react';

interface ToolbarSurfaceProps {
  children: React.ReactNode;
  className?: string;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export default function ToolbarSurface({
  children,
  className = '',
  onPointerDown,
}: ToolbarSurfaceProps) {
  return (
    <div
      className={`rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100) ${className}`}
      onPointerDown={onPointerDown}
    >
      {children}
    </div>
  );
}
