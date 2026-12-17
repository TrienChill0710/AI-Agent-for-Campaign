import { useCallback, useState } from 'react';
import type { UploadedImage } from '@/interfaces/upload.interface';

type ImagesUpdater = UploadedImage[] | ((previous: UploadedImage[]) => UploadedImage[]);

export function useUploadedImageList(
  controlledImages: UploadedImage[] | undefined,
  onImagesChange: ((images: UploadedImage[]) => void) | undefined,
) {
  const [internalImages, setInternalImages] = useState<UploadedImage[]>([]);

  const isControlled = controlledImages !== undefined;
  const images = isControlled ? controlledImages : internalImages;
  const setImages = isControlled
    ? (updater: ImagesUpdater) => {
        const next = typeof updater === 'function' ? updater(controlledImages) : updater;
        onImagesChange?.(next);
      }
    : setInternalImages;

  const clearImages = useCallback(() => {
    for (const image of images) URL.revokeObjectURL(image.preview);
    setImages([]);
  }, [images, setImages]);

  const removeImage = useCallback(
    (id: string) => {
      setImages((previous) => {
        const removed = previous.find((image) => image.id === id);
        if (removed) URL.revokeObjectURL(removed.preview);
        return previous.filter((image) => image.id !== id);
      });
    },
    [setImages],
  );

  const toggleImageSelect = useCallback(
    (id: string) => {
      setImages((previous) =>
        previous.map((image) =>
          image.id === id ? { ...image, selected: !image.selected } : image,
        ),
      );
    },
    [setImages],
  );

  return { images, setImages, clearImages, removeImage, toggleImageSelect };
}
