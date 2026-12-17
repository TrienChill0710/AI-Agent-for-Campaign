import type { MutableRefObject } from 'react';
import { useEffect, useRef } from 'react';
import type { UploadedFileData } from '@/interfaces/fileUpload.interface';
import type { UploadedImage } from '@/interfaces/upload.interface';
import { useUploadedImagesStore } from '@/stores/uploadedImagesStore';

interface UploadStoreSync {
  isUploading: boolean;
  abortUploads: () => void;
  serverDataRef: MutableRefObject<UploadedFileData[]>;
  setImages: (updater: (previous: UploadedImage[]) => UploadedImage[]) => void;
}

export function useUploadStoreSync({
  isUploading,
  abortUploads,
  serverDataRef,
  setImages,
}: UploadStoreSync) {
  // Lets CreateMockupModal read isUploading without prop drilling.
  useEffect(() => {
    useUploadedImagesStore.getState().setIsUploading(isUploading);
  }, [isUploading]);

  useEffect(() => {
    useUploadedImagesStore.getState().registerAbortFn(abortUploads);
    return () => useUploadedImagesStore.getState().registerAbortFn(null);
  }, [abortUploads]);

  // When the last upload finishes, each picture gets its server id and url.
  const wasUploading = useRef(false);
  useEffect(() => {
    if (wasUploading.current && !isUploading) {
      const serverData = serverDataRef.current;
      setImages((previous) =>
        previous.map((image) => {
          if (!image.uploading) return image;
          const match = serverData.find((entry) => entry.originalName === image.name);
          return {
            ...image,
            uploading: false,
            ...(match && { serverId: match.id, serverUrl: match.fileUrl, serverKey: match.key }),
          };
        }),
      );
    }
    wasUploading.current = isUploading;
  }, [isUploading, serverDataRef, setImages]);
}
