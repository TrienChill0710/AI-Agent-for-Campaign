'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import NextImage from 'next/image';
import { X } from 'lucide-react';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import IconButton from '@/components/system/IconButton/IconButton';
import Popover from '@/components/system/Popover/Popover';
import {
  useCollectionChoiceList,
  type ChooserAssetType,
  type LibraryAssetChoice,
} from '@/hooks/artwork/editor/useLibraryAssetItems';

function ItemTile({ item }: { item: LibraryAssetChoice }): React.ReactElement {
  return (
    <span className='border-1-5 flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-xl border-solid border-(--border-neutral-light) bg-(--background-common-surface) p-1.5'>
      {item.fill ? (
        <span className='block size-11.25 rounded-lg' style={{ backgroundColor: item.fill.hex }} />
      ) : item.src ? (
        <span className='relative block size-11.25'>
          <NextImage src={item.src} alt='' fill sizes='45px' unoptimized className='object-cover' />
        </span>
      ) : null}
    </span>
  );
}

function ItemRowSkeleton({ rows }: { rows: number }): React.ReactElement {
  return (
    <>
      {Array.from({ length: rows }, (_, index) => (
        <SkeletonBlock key={index} className='h-19' />
      ))}
    </>
  );
}

export default function CollectionItemsDropdown({
  isOpen,
  onClose,
  triggerRef,
  title,
  assetType,
  libraryId,
  collectionId,
}: {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  title: string;
  assetType: ChooserAssetType;
  libraryId: number | null;
  collectionId: number;
}): React.ReactElement {
  const { items, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useCollectionChoiceList({ assetType, libraryId, collectionId });
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (contentRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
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
            <ItemRowSkeleton rows={3} />
          ) : items.length === 0 ? (
            <p className='t12-medium py-6 text-center text-(--content-neutral-light)'>
              No items in this collection yet
            </p>
          ) : (
            items.map((item) => (
              <div key={item.id} className='flex items-center gap-3 rounded-lg p-2'>
                <ItemTile item={item} />
                <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
                  {item.name}
                </span>
              </div>
            ))
          )}
          <LoadMoreSentinel
            className='h-px'
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
            loadingComponent={<ItemRowSkeleton rows={1} />}
          />
        </div>
      </div>
    </Popover>
  );
}
