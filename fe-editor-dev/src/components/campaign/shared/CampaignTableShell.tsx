'use client';

import type { ReactNode } from 'react';

interface CampaignTableShellProps {
  children: ReactNode;
}

export default function CampaignTableShell({ children }: CampaignTableShellProps) {
  return (
    <div className='flex min-h-0 flex-1 flex-col p-6'>
      <div className='flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-inverse)'>
        {children}
      </div>
    </div>
  );
}

interface CampaignTableScrollerProps {
  isEmpty: boolean;
  children: ReactNode;
}

export function CampaignTableScroller({ isEmpty, children }: CampaignTableScrollerProps) {
  return (
    <div className={`min-h-0 flex-1 overflow-y-auto ${isEmpty ? 'flex' : ''}`}>{children}</div>
  );
}
