'use client';

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { LoaderCircle, Plus, X } from 'lucide-react';
import BoxEmpty from '@/assets/images/common/box-empty.svg';
import FolderMini from '@/assets/images/common/folder-mini-blue.svg';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';
import FolderArtwork from '@/components/library/FolderArtwork';
import { useMoveTargetsSource } from '@/components/library/MoveTargetsContext';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import SearchField from '@/components/system/SearchField/SearchField';
import { DEBOUNCE_SEARCH_MS } from '@/constants/common.constant';

export interface MoveTarget {
  id: number | string;
  name: string;
  subtitle?: string;
  previews?: string[];
  /** Replaces the folder artwork, e.g. a collection drawn like its card. */
  thumbnail?: ReactNode;
  disabled?: boolean;
}

/** What the popover moves into; it sets every word in the popover (EPIC-13 §4, R-A33, R-A40). */
export type MoveScope = 'library' | 'collection' | 'folder';

export const MOVE_SCOPE_COPY: Record<MoveScope, { title: string; search: string; empty: string }> =
  {
    library: { title: 'Move to library', search: 'Search library...', empty: 'No library yet' },
    collection: {
      title: 'Move to Collection',
      search: 'Search collection...',
      empty: 'No collection yet',
    },
    folder: { title: 'Move to Folder', search: 'Search folder...', empty: 'No folder yet' },
  };

interface MoveToLibraryPanelProps {
  targets: MoveTarget[];
  selectedId?: number | string | null;
  onSelect: (id: number | string) => void;
  onClose: () => void;
  onConfirm?: () => void;
  isMoving?: boolean;
  isFloating?: boolean;
  scope?: MoveScope;
  searchPlaceholder?: string;
  /** Shows an "Add new …" entry; the artwork listing creates folders from here. Assets leave it out. */
  onAddLibrary?: () => void;
}

/** The Move popover only moves unless `onAddLibrary` is given; the current parent is left out by the caller. */
export default function MoveToLibraryPanel({
  targets,
  selectedId,
  onSelect,
  onClose,
  onConfirm,
  isMoving,
  isFloating,
  scope = 'library',
  searchPlaceholder,
  onAddLibrary,
}: MoveToLibraryPanelProps) {
  const copy = MOVE_SCOPE_COPY[scope];
  const [search, setSearch] = useState('');
  const source = useMoveTargetsSource();
  const onSearch = source?.onSearch;
  const query = search.trim().toLowerCase();
  const hasMore = Boolean(source?.hasNextPage);

  useEffect(() => {
    onSearch?.('');
  }, [onSearch]);

  useEffect(() => {
    if (!onSearch) return;
    const timer = window.setTimeout(() => onSearch(search.trim()), DEBOUNCE_SEARCH_MS);
    return () => window.clearTimeout(timer);
  }, [search, onSearch]);

  const visibleTargets = useMemo(() => {
    if (!query) return targets;
    return targets.filter((target) => target.name.toLowerCase().includes(query));
  }, [targets, query]);

  return (
    <div
      className={`flex w-83.25 flex-col ${
        isFloating
          ? 'overflow-hidden rounded-2xl bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100)'
          : ''
      }`}
    >
      <div className='flex flex-col gap-4 px-4 pt-4 pb-2'>
        <div className='flex items-center justify-between gap-4'>
          <p className='t16-semibold text-(--content-neutral-strong)'>{copy.title}</p>
          <IconButton size='24' icon={<X size={16} />} aria-label='Close' onPress={onClose} />
        </div>

        <SearchField
          size='small'
          value={search}
          onChange={setSearch}
          placeholder={searchPlaceholder ?? copy.search}
          className='w-full!'
        />

        {onAddLibrary && (
          <Button
            variant='outline'
            color='neutral'
            size='small'
            icon='left'
            iconElement={<Plus size={16} />}
            onPress={onAddLibrary}
            wrapperClassName='flex w-full'
            className='w-full'
          >
            Add new {scope}
          </Button>
        )}
      </div>

      {targets.length === 0 && !hasMore && (!query || !source) ? (
        <div className='px-4 py-6'>
          <div className='flex flex-col items-center gap-2'>
            <BoxEmpty className='h-18 w-18 shrink-0' />
            <p className='t14-medium text-(--content-neutral-strong)'>{copy.empty}</p>
          </div>
        </div>
      ) : visibleTargets.length === 0 && !hasMore ? (
        <p className='px-4 py-6 text-center t14-medium text-(--content-neutral-light)'>
          No results found
        </p>
      ) : (
        <div className='flex max-h-80 min-h-0 flex-col gap-2.5 overflow-y-auto px-4 py-2'>
          {visibleTargets.map((target) => (
            <button
              key={target.id}
              type='button'
              disabled={target.disabled}
              onClick={() => onSelect(target.id)}
              className={`flex shrink-0 cursor-pointer items-center rounded-xl px-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent ${
                isFloating ? 'h-18 gap-4' : 'h-20.5 gap-3 border'
              } ${
                selectedId === target.id
                  ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                  : `hover:bg-(--background-neutral-light) ${isFloating ? '' : 'border-(--border-neutral-light)'}`
              }`}
            >
              {target.thumbnail ??
                (target.previews?.length ? (
                  <span className='relative w-14 shrink-0' style={{ aspectRatio: '202 / 179' }}>
                    <FolderArtwork previews={target.previews} unoptimized />
                  </span>
                ) : (
                  <FolderMini className='h-10.5 w-14 shrink-0' />
                ))}
              <span className='flex min-w-0 flex-col gap-0.5'>
                <span
                  className={`truncate text-(--content-neutral-strong) ${
                    isFloating ? 't14-medium' : 't14-semibold'
                  }`}
                >
                  {target.name}
                </span>
                {target.subtitle && (
                  <span className='truncate t12-regular text-(--content-neutral-medium)'>
                    {target.subtitle}
                  </span>
                )}
              </span>
            </button>
          ))}
          {source && hasMore && (
            <>
              <div className='flex h-10 shrink-0 items-center justify-center'>
                {source.isFetchingNextPage && (
                  <div
                    role='status'
                    aria-label='Loading more'
                    className='size-6 animate-spin rounded-full border-3 border-(--content-primary-default) border-t-transparent'
                  />
                )}
              </div>
              <LoadMoreSentinel
                hasNextPage={source.hasNextPage}
                isFetchingNextPage={source.isFetchingNextPage}
                fetchNextPage={source.fetchNextPage}
                loadingComponent={null}
                className='h-px shrink-0'
              />
            </>
          )}
        </div>
      )}

      <div className='px-4 pt-2 pb-4'>
        <Button
          variant='fill'
          color='primary'
          size='medium'
          onPress={onConfirm}
          isDisabled={!visibleTargets.some((target) => target.id === selectedId) || isMoving}
          icon={isMoving ? 'left' : 'none'}
          iconElement={<LoaderCircle size={16} className='animate-spin' aria-hidden />}
          wrapperClassName='flex w-full'
          className='w-full'
        >
          {copy.title}
        </Button>
      </div>
    </div>
  );
}
