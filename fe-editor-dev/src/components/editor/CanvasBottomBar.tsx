'use client';

import { memo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import AddImageButton from '@/components/system/AddImageButton/AddImageButton';
import { useSwiperNavigation } from '@/hooks/useSwiperNavigation';

export interface CanvasBottomBarItem {
  id: string;
  name: string;
  preview?: string;
}

interface CanvasBottomBarProps {
  items: CanvasBottomBarItem[];
  activeItemId: string | null;
  maxWidth: number;
  className?: string;
  hidden?: boolean;
  gradientColorClassName?: string;
  onSelect: (id: string) => void;
  onDelete?: (id: string) => void;
  onAdd?: () => void;
}

function StripThumbnail({
  item,
  activeItemId,
}: {
  item: CanvasBottomBarItem;
  activeItemId: string | null;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className='flex h-full w-full items-center justify-center bg-white t10-semibold text-(--content-neutral-medium)'>
        {item.name}
      </div>
    );
  }

  return (
    <Image
      src={item.preview ?? ''}
      alt={item.name}
      width={64}
      height={64}
      priority={item.id === activeItemId}
      className='h-full w-full object-cover'
      onError={() => setHasError(true)}
      unoptimized
    />
  );
}

function CanvasBottomBar({
  items,
  activeItemId,
  maxWidth,
  className = '',
  hidden = false,
  gradientColorClassName = 'from-(--background-common-canvas)',
  onSelect,
  onDelete,
  onAdd,
}: CanvasBottomBarProps) {
  const { swiperInstance, isBeginning, isEnd, handleSwiper, handleSlideChange } =
    useSwiperNavigation(items.length);
  const canScroll = !(isBeginning && isEnd);
  const stripClassName = `relative z-10 mt-6 w-full ${className} ${
    hidden ? 'opacity-0 pointer-events-none' : ''
  }`;

  return (
    <div className={stripClassName} style={{ maxWidth }} data-preserve-selection data-panel>
      <div className='relative h-16 w-full'>
        <Swiper
          modules={[Navigation]}
          slidesPerView='auto'
          spaceBetween={12}
          centerInsufficientSlides
          className='h-16 px-6'
          onSwiper={handleSwiper}
          onSlideChange={handleSlideChange}
          onReachBeginning={handleSlideChange}
          onReachEnd={handleSlideChange}
          onFromEdge={handleSlideChange}
        >
          {items.map((item) => (
            <SwiperSlide key={item.id} style={{ width: 64 }}>
              <div className='group relative h-16 w-16 shrink-0'>
                <button
                  type='button'
                  title={item.name}
                  aria-label={item.name}
                  onClick={() => onSelect(item.id)}
                  className='relative h-16 w-16 cursor-pointer overflow-hidden rounded-lg bg-white focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
                >
                  {item.preview ? (
                    <StripThumbnail item={item} activeItemId={activeItemId} />
                  ) : (
                    <div className='flex h-full w-full items-center justify-center bg-white t10-semibold text-(--content-neutral-medium)'>
                      {item.name}
                    </div>
                  )}
                  <span
                    aria-hidden='true'
                    className={`pointer-events-none absolute inset-0 rounded-lg transition-colors ${
                      activeItemId === item.id
                        ? 'border-2 border-(--border-primary-default)'
                        : 'border border-(--border-neutral-light) group-hover:border-(--border-primary-light-hover)'
                    }`}
                  />
                </button>

                {onDelete && items.length > 1 && (
                  <button
                    type='button'
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(item.id);
                    }}
                    className='invisible absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-(--background-overlay-default) text-(--content-others-inverse) opacity-0 transition-opacity hover:bg-(--background-danger-default) group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 size={10} aria-hidden='true' />
                  </button>
                )}
              </div>
            </SwiperSlide>
          ))}

          {onAdd && (
            <SwiperSlide style={{ width: 64 }}>
              <AddImageButton onPress={onAdd} />
            </SwiperSlide>
          )}
        </Swiper>

        {!isBeginning && (
          <div
            aria-hidden='true'
            className={`pointer-events-none absolute top-0 bottom-0 left-0 w-6 bg-linear-to-r ${gradientColorClassName} to-transparent`}
          />
        )}
        {!isEnd && (
          <div
            aria-hidden='true'
            className={`pointer-events-none absolute top-0 right-0 bottom-0 w-6 bg-linear-to-l ${gradientColorClassName} to-transparent`}
          />
        )}

        {canScroll && (
          <button
            type='button'
            onClick={() => swiperInstance?.slidePrev()}
            disabled={isBeginning}
            className='absolute -left-3 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-(--background-neutral-light) transition-colors hover:bg-(--background-neutral-medium) disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
            aria-label='Previous item'
          >
            <ChevronLeft size={16} className='text-(--content-neutral-medium)' aria-hidden='true' />
          </button>
        )}
        {canScroll && (
          <button
            type='button'
            onClick={() => swiperInstance?.slideNext()}
            disabled={isEnd}
            className='absolute -right-3 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-(--background-neutral-light) transition-colors hover:bg-(--background-neutral-medium) disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
            aria-label='Next item'
          >
            <ChevronRight
              size={16}
              className='text-(--content-neutral-medium)'
              aria-hidden='true'
            />
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(CanvasBottomBar);
