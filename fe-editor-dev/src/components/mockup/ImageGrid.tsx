'use client';

import type { UploadedImage } from '@/interfaces/upload.interface';
import ImageCard from './ImageCard';

interface ImageGridProps {
  images: UploadedImage[];
  onToggleSelect: (id: string) => void;
}

export default function ImageGrid({ images, onToggleSelect }: ImageGridProps) {
  return (
    <div className='flex-1 overflow-auto min-h-0'>
      <div className='grid grid-cols-5 gap-4'>
        {images.map((image) => (
          <ImageCard
            key={image.id}
            preview={image.preview}
            name={image.name}
            selected={image.selected}
            uploading={image.uploading}
            onClick={() => onToggleSelect(image.id)}
          />
        ))}
      </div>
    </div>
  );
}
