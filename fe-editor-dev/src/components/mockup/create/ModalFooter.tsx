'use client';

import { ChevronLeft, ChevronRight, Trash } from 'lucide-react';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import Image from 'next/image';
import Button from '@/components/system/Button/Button';
import type { TemplateImage } from '@/interfaces/mockup.interface';
import type { UploadedImage } from '@/interfaces/upload.interface';
import { useSwiperNavigation } from '@/hooks/useSwiperNavigation';

interface SelectedItem {
  id: string;
  preview: string;
  name: string;
}

interface ModalFooterProps {
  onSubmit: () => void;
  disabled?: boolean;
  submitText?: string;
  selectedImages?: UploadedImage[];
  selectedTemplates?: TemplateImage[];
  selectedApiUploaded?: TemplateImage[];
  onRemoveItem?: (id: string) => void;
}

export default function ModalFooter({
  onSubmit,
  disabled = false,
  submitText = 'Add to editor',
  selectedImages = [],
  selectedTemplates = [],
  selectedApiUploaded = [],
  onRemoveItem,
}: ModalFooterProps) {
  const selectedItems: SelectedItem[] = [
    ...selectedImages.map((img) => ({
      id: img.id,
      preview: img.preview,
      name: img.name,
    })),
    ...selectedTemplates.map((tpl) => ({
      id: tpl.id,
      preview: tpl.preview,
      name: tpl.name,
    })),
    ...selectedApiUploaded.map((img) => ({
      id: img.id,
      preview: img.preview,
      name: img.name,
    })),
  ].reverse();

  const { swiperInstance, isBeginning, isEnd, handleSwiper, handleSlideChange } =
    useSwiperNavigation(selectedItems.length);

  const canScroll = !(isBeginning && isEnd);

  return (
    <div className='flex items-center gap-6 border-t border-(--border-neutral-light) px-6 py-4 shadow-(--effect-elevation-top-100)'>
      <div className='flex-1 min-w-0 flex items-center relative '>
        {canScroll && (
          <button
            type='button'
            onClick={() => swiperInstance?.slidePrev()}
            disabled={isBeginning}
            className='absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-(--background-neutral-light) hover:bg-(--background-neutral-medium) cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
            aria-label='Previous item'
          >
            <ChevronLeft size={16} className='text-(--content-neutral-medium)' aria-hidden='true' />
          </button>
        )}

        <div
          className={`flex-1 min-w-0 h-16 relative overflow-hidden ${!isBeginning ? '-ml-6' : ''}`}
        >
          <Swiper
            modules={[Navigation]}
            slidesPerView='auto'
            spaceBetween={8}
            onSwiper={handleSwiper}
            onSlideChange={handleSlideChange}
            onReachBeginning={handleSlideChange}
            onReachEnd={handleSlideChange}
            onFromEdge={handleSlideChange}
            className='h-16'
          >
            {selectedItems.map((item) => (
              <SwiperSlide key={item.id} style={{ width: 64 }}>
                <div className='group relative w-16 h-16 rounded-xl overflow-hidden border border-(--border-neutral-light)'>
                  <Image
                    src={item.preview}
                    alt={item.name}
                    width={64}
                    height={64}
                    className='w-full h-full object-cover'
                  />
                  {onRemoveItem && (
                    <button
                      type='button'
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveItem(item.id);
                      }}
                      className='absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash size={16} className='text-white' aria-hidden='true' />
                    </button>
                  )}
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {!isBeginning && (
            <div
              aria-hidden='true'
              className='absolute left-0 top-0 bottom-0 w-6 pointer-events-none bg-linear-to-r from-(--background-common-surface) to-transparent'
            />
          )}
          {!isEnd && (
            <div
              aria-hidden='true'
              className='absolute right-0 top-0 bottom-0 w-6 pointer-events-none bg-linear-to-l from-(--background-common-surface) to-transparent'
            />
          )}
        </div>

        {canScroll && (
          <button
            type='button'
            onClick={() => swiperInstance?.slideNext()}
            disabled={isEnd}
            className='absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-(--background-neutral-light) hover:bg-(--background-neutral-medium) cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-(--border-primary-default) focus-visible:outline-offset-2'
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

      <Button
        variant='fill'
        color='primary'
        size='large'
        isDisabled={disabled}
        onPress={onSubmit}
        className='shrink-0'
      >
        {submitText}
      </Button>
    </div>
  );
}
