'use client';

import type React from 'react';
import { useLayoutEffect, useRef } from 'react';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import Button from '@/components/system/Button/Button';
import CardGridSkeleton from '../shared/CardGridSkeleton';
import SearchNoResult from '../shared/SearchNoResult';
import { BackRow } from '../shared/assetChooser/AssetChooserCards';
import { OBJECT_LIBRARY_TEXT } from '@/constants/artworkObject.constants';
import { useArtworkObjectPanelLibrary } from '@/hooks/artwork/useArtworkObjectLibrary';
import { useObjectFolderNavigation } from '@/hooks/artwork/useObjectFolderNavigation';
import { useObjectStore, type ArtworkObjectItem } from '@/stores/artwork/objectStore';
import ObjectLibraryLoadError from './ObjectLibraryLoadError';
import ObjectOnboardingBubble from './ObjectOnboardingBubble';
import ObjectPanelGrid, { ObjectPanelEmptyState } from './ObjectPanelGrid';
import classNames from 'classnames';
import PresetPanelHeader from '../shared/PresetPanelHeader';

interface ArtworkObjectPanelProps {
  onClose: () => void;
  onManageObjects: () => void;
  onSelectObject?: (object: ArtworkObjectItem) => void;
  onObjectPointerDown?: (
    object: ArtworkObjectItem,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
}

export default function ArtworkObjectPanel({
  onClose,
  onManageObjects,
  onSelectObject,
  onObjectPointerDown,
}: ArtworkObjectPanelProps): React.ReactElement {
  const onboardingStep = useObjectStore((state) => state.onboardingStep);
  const advanceOnboarding = useObjectStore((state) => state.advanceOnboarding);
  const { folder, search, setSearch, debouncedSearch, openFolder, backToRoot } =
    useObjectFolderNavigation();
  const {
    entries,
    isLoading,
    isError,
    isPlaceholderData,
    retry,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useArtworkObjectPanelLibrary(debouncedSearch, folder, backToRoot);
  const onboardingBubbleRef = useRef<HTMLDivElement>(null);
  const previousBubbleRectRef = useRef<DOMRect | null>(null);
  const bubbleAnimationRef = useRef<Animation | null>(null);

  // Search runs server-side: no results while searching (or while the previous
  // search's results are still shown) means "no match", not an empty library/folder.
  const isLevelEmpty =
    !isLoading && !isError && !isPlaceholderData && !debouncedSearch.trim() && entries.length === 0;
  const isLibraryEmpty = isLevelEmpty && !folder;
  const showSearch = !isLoading && !isError && !isLibraryEmpty;

  useLayoutEffect(() => {
    const bubbleElement = onboardingBubbleRef.current;

    if (!bubbleElement || onboardingStep === 0) {
      previousBubbleRectRef.current = null;
      bubbleAnimationRef.current?.cancel();
      bubbleAnimationRef.current = null;
      return;
    }

    const nextRect = bubbleElement.getBoundingClientRect();
    const previousRect = previousBubbleRectRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    bubbleAnimationRef.current?.cancel();
    bubbleAnimationRef.current = null;

    if (previousRect && !prefersReducedMotion) {
      const deltaX = previousRect.left - nextRect.left;
      const deltaY = previousRect.top - nextRect.top;

      if (Math.abs(deltaX) > 0.5 || Math.abs(deltaY) > 0.5) {
        bubbleAnimationRef.current = bubbleElement.animate(
          [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'translate(0, 0)' }],
          {
            duration: 260,
            easing: 'cubic-bezier(0.2, 0, 0, 1)',
          },
        );
      }
    }

    previousBubbleRectRef.current = nextRect;
  }, [onboardingStep]);

  return (
    <div className='relative'>
      {onboardingStep > 0 && (
        <div
          ref={onboardingBubbleRef}
          className={classNames('absolute z-10', {
            'bottom-21.5 -left-6': onboardingStep === 2,
            'top-24.75 left-36.75': onboardingStep === 1,
          })}
        >
          <ObjectOnboardingBubble
            step={onboardingStep === 2 ? 2 : 1}
            onDismiss={advanceOnboarding}
          />
        </div>
      )}
      <section
        className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
        data-panel
        aria-label='Object library'
      >
        <PresetPanelHeader
          title='Object'
          onClose={onClose}
          showSearch={showSearch}
          searchValue={search}
          onSearchChange={setSearch}
        />

        {folder && <BackRow title={folder.name} onBack={backToRoot} />}

        <InfiniteScroll
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          className='flex min-h-0 flex-1 flex-col px-4 py-5'
        >
          {isLoading ? (
            <CardGridSkeleton count={6} className='grid grid-cols-2 gap-x-3 gap-y-5' />
          ) : isError ? (
            <ObjectLibraryLoadError onRetry={retry} />
          ) : isLibraryEmpty ? (
            <ObjectPanelEmptyState />
          ) : entries.length === 0 ? (
            isLevelEmpty ? (
              <p className='m-0 py-10 text-center t12-regular text-(--content-neutral-medium)'>
                {OBJECT_LIBRARY_TEXT.folderEmpty}
              </p>
            ) : (
              <SearchNoResult />
            )
          ) : (
            <ObjectPanelGrid
              entries={entries}
              onOpenFolder={openFolder}
              onSelectObject={onSelectObject}
              onObjectPointerDown={onObjectPointerDown}
            />
          )}
        </InfiniteScroll>

        {showSearch && (
          <div className='px-4 pb-4 pt-4 border-t border-(--border-neutral-light)'>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              onPress={onManageObjects}
              className='w-full justify-center'
              wrapperClassName='flex w-full'
            >
              Manage Object
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
