import type React from 'react';

interface EditorCanvasHeaderProps {
  children: React.ReactNode;
  floating?: boolean;
}

export default function EditorCanvasHeader({
  children,
  floating = false,
}: EditorCanvasHeaderProps) {
  const className = floating
    ? 'pointer-events-none absolute left-0 top-0 z-30 flex h-[72px] w-full items-center justify-between bg-transparent px-4' // design-allow-arbitrary: legacy layout/styling
    : 'flex h-[72px] shrink-0 items-center justify-between px-4'; // design-allow-arbitrary: legacy layout/styling;

  return <header className={className}>{children}</header>;
}
