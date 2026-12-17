'use client';

import { Info, X } from 'lucide-react';
import type React from 'react';
import { InfoBubble } from '@/components/artwork/editor/panels/image/InfoBubble';
import { useMoonphaseFailedUploads } from './useMoonphaseUploads';

export default function MoonphaseFailedUploads(): React.ReactElement | null {
  const failed = useMoonphaseFailedUploads((state) => state.failed);
  const clear = useMoonphaseFailedUploads((state) => state.clear);
  if (!failed.length) return null;

  return (
    <section
      data-panel
      aria-label='Upload failed'
      className='fixed right-4 bottom-4 z-30 flex max-h-50 w-62 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface) shadow-lg'
    >
      <div className='flex shrink-0 items-center justify-between border-b border-(--border-neutral-light) px-4 py-3'>
        <span className='t14-semibold text-(--content-neutral-strong)'>Upload failed</span>
        <button
          type='button'
          aria-label='Close upload failed'
          onClick={clear}
          className='flex size-6 cursor-pointer items-center justify-center rounded p-1 text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-subtle)'
        >
          <X size={16} />
        </button>
      </div>
      <ul className='flex min-h-0 flex-col gap-3 overflow-y-auto px-4 py-3'>
        {failed.map((item) => (
          <li key={item.id} className='flex items-center gap-2'>
            <span className='t14-regular min-w-0 flex-1 truncate text-(--content-neutral-medium)'>
              {item.name}
            </span>
            <InfoBubble text={item.reason} width={220} placement='top'>
              <Info size={16} className='cursor-pointer text-(--content-danger-default)' />
            </InfoBubble>
          </li>
        ))}
      </ul>
    </section>
  );
}
