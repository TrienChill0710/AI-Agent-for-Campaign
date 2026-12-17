'use client';

import { X } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef } from 'react';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import FontSample from '@/components/assets/FontSample';
import IconButton from '@/components/system/IconButton/IconButton';
import Popover from '@/components/system/Popover/Popover';
import { useFontCollectionItems } from '../fonts/useFontLibraryData';

/** The fonts of one collection, as the eye on a font choice shows them (the media tabs have the same for pictures). */
export default function FontCollectionItemsDropdown({
  isOpen,
  onClose,
  triggerRef,
  title,
  libraryId,
  collectionId,
}: {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  title: string;
  libraryId: number | null;
  collectionId: number;
}): React.ReactElement {
  const { items, isLoading } = useFontCollectionItems(libraryId, collectionId);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || contentRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [isOpen, onClose, triggerRef]);

  return (
    <Popover
      isOpen={isOpen}
      isNonModal
      triggerRef={triggerRef}
      placement='bottom end'
      offset={4}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className='flex flex-col rounded-xl! border-0! shadow-(--effect-elevation-bottom-100)!'
    >
      <div
        ref={contentRef}
        data-panel
        className='flex min-h-0 w-65.25 flex-col overflow-hidden rounded-xl'
      >
        <div className='flex items-center justify-between border-b border-(--border-neutral-light) p-4'>
          <span className='t12-semibold truncate text-(--content-neutral-strong)'>{title}</span>
          <IconButton
            size='24'
            icon={<X size={16} className='text-(--content-neutral-medium)' />}
            aria-label='Close'
            onPress={onClose}
            className='rounded-lg!'
          />
        </div>
        <div className='flex max-h-96 min-h-0 flex-col gap-1 overflow-y-auto p-2'>
          {isLoading && items.length === 0 ? (
            <SkeletonBlock className='h-19' />
          ) : items.length === 0 ? (
            <p className='t12-medium py-6 text-center text-(--content-neutral-light)'>
              No items in this collection yet
            </p>
          ) : (
            items.map((font) => {
              const url = font.entry?.faces[0]?.url;
              return (
                <div key={font.family} className='flex items-center gap-3 rounded-lg p-2'>
                  <span className='border-1-5 relative flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-xl border-solid border-(--border-neutral-light) bg-(--background-common-surface)'>
                    {url ? <FontSample url={url} /> : null}
                  </span>
                  <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
                    {font.family}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Popover>
  );
}
