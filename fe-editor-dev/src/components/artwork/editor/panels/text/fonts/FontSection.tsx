'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';

interface FontSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export default function FontSection({
  title,
  icon,
  children,
}: FontSectionProps): React.ReactElement {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className='flex flex-col gap-4 border-b border-(--border-neutral-light) px-2 py-5 last:border-b-0'>
      <div className='flex h-6 items-center gap-2 px-2'>
        <span className='flex size-4 shrink-0 items-center justify-center text-(--content-neutral-medium)'>
          {icon}
        </span>
        <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
          {title}
        </span>
        <button
          type='button'
          aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((prev) => !prev)}
          className='flex size-6 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) outline-none transition-colors hover:bg-(--background-neutral-light)'
        >
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>
      {collapsed ? null : <div className='flex flex-col'>{children}</div>}
    </section>
  );
}
