'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { ChevronDown, SwatchBook } from 'lucide-react';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import { findPersonalizeColorCollection } from '@/constants/personalizeColor.constants';
import ColorCollectionPanel from './ColorCollectionPanel';

export default function PersonalizeTextColorField({
  collectionId,
  onChange,
}: {
  collectionId: string | undefined;
  onChange: (id: string) => void;
}): React.ReactElement {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const collection = findPersonalizeColorCollection(collectionId);

  return (
    <>
      <button
        ref={triggerRef}
        type='button'
        aria-label='Choose your collection'
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border px-3 transition-colors ${
          open
            ? 'border-(--border-primary-default)'
            : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
        }`}
      >
        <SwatchBook size={16} className='shrink-0 text-(--content-neutral-strong)' />

        {collection ? (
          <span className='flex min-w-0 flex-1 items-center gap-1'>
            {collection.colors.map((color, index) => (
              <span
                key={`${color}-${index}`}
                className='size-4 shrink-0 rounded-full'
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
        ) : (
          <span className='t12-medium min-w-0 flex-1 truncate text-left text-(--content-neutral-medium)'>
            Choose your collection
          </span>
        )}

        <ChevronDown
          size={16}
          className={`shrink-0 text-(--content-neutral-medium) transition-transform duration-200 ${
            open ? '-rotate-180' : 'rotate-0'
          }`}
        />
      </button>

      <PanelPopover isOpen={open} triggerRef={triggerRef} onClose={() => setOpen(false)}>
        <ColorCollectionPanel
          selectedId={collectionId}
          onSelect={(id) => {
            onChange(id);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      </PanelPopover>
    </>
  );
}
