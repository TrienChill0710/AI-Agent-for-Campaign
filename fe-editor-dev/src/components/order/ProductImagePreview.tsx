'use client';

import { useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import RegenerateIcon from '@/assets/icons/regenerate.svg';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import IconButton from '@/components/system/IconButton/IconButton';
import Image from 'next/image';

interface ProductImagePreviewProps {
  images: string[];
  labels?: string[];
  onRegenerate?: () => void;
  onDownload?: (url: string) => void;
  showControls?: boolean;
}

export default function ProductImagePreview({
  images,
  labels = ['Front side', 'Back side'],
  onRegenerate,
  onDownload,
  showControls = true,
}: ProductImagePreviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  }, [images.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  }, [images.length]);

  const currentLabel = labels[currentIndex] || labels[0] || 'Front side';
  const currentImage = images[currentIndex] || images[0];

  return (
    <div className='relative bg-(--background-common-canvas) border border-(--border-neutral-light) rounded-lg p-4 w-md shrink-0 self-start aspect-square'>
      {images.length > 1 && (
        <span className='absolute left-4 top-4 bg-(--background-common-surface) border border-(--border-neutral-light) rounded px-2 py-1 t12-regular z-10 text-(--content-neutral-strong)'>
          {currentLabel}
        </span>
      )}

      <Image
        src={currentImage}
        alt={currentLabel}
        className='w-full object-cover rounded-md'
        fill
        style={{ objectFit: 'cover' }}
      />

      {showControls && images.length > 1 && (
        <>
          <div className='absolute left-3 top-1/2 -translate-y-1/2'>
            <IconButton
              size='32'
              icon={<ChevronLeft size={16} />}
              onPress={handlePrev}
              aria-label='Previous'
              className='bg-(--background-common-surface) shadow'
            />
          </div>

          <div className='absolute right-3 top-1/2 -translate-y-1/2'>
            <IconButton
              size='32'
              icon={<ChevronRight size={16} />}
              onPress={handleNext}
              aria-label='Next'
              className='bg-(--background-common-surface) shadow'
            />
          </div>
        </>
      )}

      {showControls && (
        <div className='absolute right-4 top-4 flex gap-2 shadow border border-(--border-neutral-light) px-2.75 py-1.25 rounded-full bg-(--background-common-surface)'>
          <Tooltip content='Regenerate' placement='bottom' size='medium'>
            <IconButton
              size='32'
              icon={<RegenerateIcon width={16} height={16} />}
              onPress={onRegenerate}
              aria-label='Regenerate'
            />
          </Tooltip>
          <Tooltip content='Download' placement='bottom' size='medium'>
            <IconButton
              size='32'
              icon={<Download size={16} />}
              onPress={() => currentImage && onDownload?.(currentImage)}
              isDisabled={!onDownload || !currentImage}
              aria-label='Download'
            />
          </Tooltip>
        </div>
      )}
    </div>
  );
}
