'use client';

import type React from 'react';
import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import ChevronLeftIcon from '@/assets/icons/chevron-left-16.svg';
import ChevronRightIcon from '@/assets/icons/chevron-right-16.svg';
import {
  ITEM_TILE_SIZE,
  STRIP_METRICS,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import {
  ChooserItem,
  type ChooserItemStyle,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/ChooserItem';
import IconButton from '@/components/system/IconButton/IconButton';
import TooltipText from '@/components/system/TooltipText/TooltipText';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { getScrollBehavior, useScrollEdges } from '@/hooks/useScrollEdges';
const END_BUTTON_SHADOW =
  '0 0 9.6px var(--shadow-light, rgba(0,0,0,0.1)), 0 0.8px 1.6px var(--shadow-light, rgba(0,0,0,0.1))';

type ItemPointerHandler = React.PointerEventHandler<HTMLButtonElement>;

function EdgeOverlay({
  side,
  label,
  size,
  onClick,
}: {
  side: 'left' | 'right';
  label: string;
  size: number;
  onClick: () => void;
}): React.ReactElement {
  const isLeft = side === 'left';
  return (
    <div
      className={`pointer-events-none absolute top-0 from-(--background-common-surface) from-[17.647%] to-[97.648%] to-transparent ${
        isLeft ? 'left-0 bg-linear-to-r' : 'right-0 bg-linear-to-l'
      }`}
      style={{ width: ITEM_TILE_SIZE, height: size }}
    >
      <IconButton
        size='24'
        icon={
          isLeft ? (
            <ChevronLeftIcon className='size-4 text-(--content-neutral-medium)' />
          ) : (
            <ChevronRightIcon className='size-4 text-(--content-neutral-medium)' />
          )
        }
        aria-label={label}
        onPress={onClick}
        className={`rounded-lg! pointer-events-auto absolute top-1/2 -translate-y-1/2 ${isLeft ? 'left-0' : 'right-0'}`}
      />
    </div>
  );
}

export default function CollectionStrip({
  name,
  items,
  isLoading,
  emptyText,
  fit,
  itemStyle = 'card',
  isItemSelected,
  className,
  onViewAll,
  onChoose,
  itemPointerDown,
  hideEndButton = false,
}: {
  name: string;
  items: LibraryAssetChoice[];
  isLoading: boolean;
  emptyText?: string;
  fit: 'cover' | 'contain';
  itemStyle?: ChooserItemStyle;
  isItemSelected?: (item: LibraryAssetChoice) => boolean;
  className: string;
  onViewAll: () => void;
  onChoose: (item: LibraryAssetChoice) => void;
  itemPointerDown?: (item: LibraryAssetChoice) => ItemPointerHandler | undefined;
  hideEndButton?: boolean;
}): React.ReactElement {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const edges = useScrollEdges(scrollerRef);
  const { size, gap, perView } = STRIP_METRICS[itemStyle];
  const hasOverflow = items.length > perView;
  const isEmpty = Boolean(emptyText) && !isLoading && items.length === 0;

  const scrollBy = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({
      left: direction * perView * (size + gap),
      behavior: getScrollBehavior(),
    });

  const renderItem = (item: LibraryAssetChoice) => (
    <ChooserItem
      key={item.id}
      item={item}
      itemStyle={itemStyle}
      tile
      fit={fit}
      selected={isItemSelected?.(item)}
      onChoose={onChoose}
      onPointerDown={itemPointerDown?.(item)}
    />
  );

  return (
    <div className={`flex w-full flex-col gap-3 ${className}`}>
      <div className='flex items-center justify-between gap-2'>
        <TooltipText
          text={name}
          offset={6}
          excludeFromTabOrder
          triggerClassName='min-w-0'
          className='t12-semibold text-(--content-neutral-strong)'
        />
        {isEmpty ? null : (
          <button
            type='button'
            onClick={onViewAll}
            className='t12-medium shrink-0 cursor-pointer text-(--content-neutral-medium)'
          >
            View all
          </button>
        )}
      </div>
      {isEmpty ? (
        <p className='t12-medium m-0 text-(--content-neutral-light)'>{emptyText}</p>
      ) : (
        <div className='relative w-full'>
          <div
            ref={scrollerRef}
            onScroll={edges.syncEdges}
            className={`scrollbar-none flex items-center overflow-x-auto ${hasOverflow ? '-my-2.5 py-2.5 pr-2.5' : ''}`}
            style={{ gap }}
          >
            {isLoading
              ? Array.from({ length: perView }).map((_, index) => (
                  <div
                    key={index}
                    className={`shrink-0 animate-pulse bg-(--background-neutral-light) ${
                      itemStyle === 'swatch' ? 'rounded-full' : 'rounded-xl'
                    }`}
                    style={{ width: size, height: size }}
                  />
                ))
              : items.map(renderItem)}
            {hasOverflow && !hideEndButton ? (
              <button
                type='button'
                aria-label={`View all ${name}`}
                onClick={onViewAll}
                className='flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--background-common-surface) text-(--content-neutral-medium)'
                style={{ boxShadow: END_BUTTON_SHADOW }}
              >
                <ArrowRight size={15.36} />
              </button>
            ) : null}
          </div>
          {hasOverflow && !edges.atStart ? (
            <EdgeOverlay side='left' label='Scroll left' size={size} onClick={() => scrollBy(-1)} />
          ) : null}
          {hasOverflow && !edges.atEnd ? (
            <EdgeOverlay
              side='right'
              label='Scroll right'
              size={size}
              onClick={() => scrollBy(1)}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
