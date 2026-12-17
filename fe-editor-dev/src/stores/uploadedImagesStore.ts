import { create } from 'zustand';
import type { UploadedImage } from '@/interfaces/upload.interface';

interface UploadedImagesStoreState {
  images: UploadedImage[];
  setImages: (images: UploadedImage[] | ((prev: UploadedImage[]) => UploadedImage[])) => void;
  isUploading: boolean;
  setIsUploading: (v: boolean) => void;
  abortFn: (() => void) | null;
  registerAbortFn: (fn: (() => void) | null) => void;
}

export const useUploadedImagesStore = create<UploadedImagesStoreState>((set) => ({
  images: [],
  setImages: (images) =>
    set((state) => ({
      images: typeof images === 'function' ? images(state.images) : images,
    })),
  isUploading: false,
  setIsUploading: (v) => set({ isUploading: v }),
  abortFn: null,
  registerAbortFn: (fn) => set({ abortFn: fn }),
}));
