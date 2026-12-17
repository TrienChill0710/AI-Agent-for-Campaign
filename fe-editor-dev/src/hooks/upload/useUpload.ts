import { useMutation } from '@tanstack/react-query';
import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import type { UploadFile } from '@/components/upload/UploadFileList';
import { MAX_FILE_SIZE, MAX_IMAGES } from '@/constants/format.constant';
import { RASTER_EXTENSIONS } from '@/constants/upload.constant';
import type { UploadedFileData, UseUploadOptions } from '@/interfaces/fileUpload.interface';
import type { UploadedImage } from '@/interfaces/upload.interface';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { useUploadedImagesStore } from '@/stores/uploadedImagesStore';
import { useDropZone } from '@/hooks/upload/useDropZone';
import { useFileScreening } from '@/hooks/upload/useFileScreening';
import { useUploadedImageList } from '@/hooks/upload/useUploadedImageList';
import { useUploadStoreSync } from '@/hooks/upload/useUploadStoreSync';
import { apiErrorMessage } from '@/utils/apiError.util';
import { removeFileExtension, toUploadBatches } from '@/utils/fileUpload.util';

const isAbort = (error: unknown) => error instanceof Error && error.name === 'AbortError';

export function useUpload(options: UseUploadOptions = {}) {
  const {
    extensions = RASTER_EXTENSIONS,
    screen,
    maxFileSize = MAX_FILE_SIZE,
    onAllCompleted,
    defaultSelected = true,
    images: controlledImages,
    onImagesChange,
    maxImages = MAX_IMAGES,
    variant = 'original',
    destinationOf,
    summary = false,
  } = options;

  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [uploadedFilesData, setUploadedFilesData] = useState<UploadedFileData[]>([]);
  const hasStartedUpload = useRef(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadsRef = useRef(0);
  const hasCalledOnAllCompletedRef = useRef(false);
  const uploadedFilesDataRef = useRef<UploadedFileData[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const cancelledIdsRef = useRef(new Set<string>());

  const upload = useMutation({
    ...uploadMutation('image'),
    mutationKey: ['upload-image', 'no-message'],
  });

  const { images, setImages, clearImages, removeImage, toggleImageSelect } = useUploadedImageList(
    controlledImages,
    onImagesChange,
  );

  const checkAllCompleted = useCallback(
    (newUploadedFiles: UploadedFileData[] = []) => {
      pendingUploadsRef.current -= 1;

      uploadedFilesDataRef.current = [...uploadedFilesDataRef.current, ...newUploadedFiles];

      setUploadedFilesData(uploadedFilesDataRef.current);

      // onAllCompleted fires once, after the last batch
      if (pendingUploadsRef.current <= 0 && onAllCompleted && !hasCalledOnAllCompletedRef.current) {
        hasCalledOnAllCompletedRef.current = true;
        const finalData = uploadedFilesDataRef.current;
        setTimeout(() => {
          onAllCompleted(finalData);
        }, 500);
      }
    },
    [onAllCompleted],
  );

  const uploadBatch = useCallback(
    async (files: File[], ids: string[]) => {
      const setStatus = (status: UploadFile['status'], error?: string) =>
        setUploadFiles((prev) =>
          prev.map((f) =>
            ids.includes(f.id) && f.status !== 'cancelled' ? { ...f, status, error } : f,
          ),
        );

      setStatus('uploading');

      try {
        const uploaded = await upload.mutateAsync({
          files,
          variant,
          signal: abortControllerRef.current?.signal,
        });

        setStatus('success');
        checkAllCompleted(
          uploaded.flatMap((media, index) =>
            cancelledIdsRef.current.has(ids[index])
              ? []
              : [
                  {
                    id: media.mediaId,
                    key: media.key,
                    fileUrl: media.fileUrl,
                    fileName: media.fileName,
                    originalName: removeFileExtension(files[index].name),
                    relativePath: files[index].webkitRelativePath || undefined,
                  },
                ],
          ),
        );
      } catch (error) {
        if (isAbort(error)) return;
        console.error('Upload error:', error);
        if (!summary) toast.danger('Upload failed. Please try again.');
        setStatus('error', apiErrorMessage(error, 'Upload failed'));
        checkAllCompleted([]);
      }
    },
    [upload, checkAllCompleted, variant, summary],
  );

  const startBatches = useCallback(
    (items: Array<{ file: File; id: string }>) => {
      const chunks = toUploadBatches(items);
      pendingUploadsRef.current += chunks.length;
      for (const chunk of chunks) {
        uploadBatch(
          chunk.map((item) => item.file),
          chunk.map((item) => item.id),
        );
      }
    },
    [uploadBatch],
  );

  const handleFilesSelected = useCallback(
    (files: File[], rejected: UploadFile[] = []) => {
      if (files.length === 0) {
        if (rejected.length) setUploadFiles((prev) => [...prev, ...rejected]);
        return;
      }
      hasStartedUpload.current = true;

      abortControllerRef.current = new AbortController();

      // A new upload with nothing pending starts a new completion
      if (pendingUploadsRef.current === 0) {
        hasCalledOnAllCompletedRef.current = false;
        uploadedFilesDataRef.current = [];
        cancelledIdsRef.current.clear();
      }

      let filesToProcess = files;
      if (files.length > maxImages) {
        toast.danger(`Maximum ${maxImages} images per upload reached`);
        filesToProcess = files.slice(0, maxImages);
      }

      const newFiles: UploadFile[] = filesToProcess.map((file) => ({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: removeFileExtension(file.name),
        status: 'pending' as const,
        file,
        destination: destinationOf?.(file, filesToProcess),
      }));

      const newImages: UploadedImage[] = filesToProcess.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
        file,
        preview: URL.createObjectURL(file),
        name: removeFileExtension(file.name),
        selected: defaultSelected,
        uploading: true,
      }));
      setImages((prev) => [...prev, ...newImages]);

      setUploadFiles((prev) => [...prev, ...newFiles, ...rejected]);

      startBatches(filesToProcess.map((file, index) => ({ file, id: newFiles[index].id })));
    },
    [defaultSelected, maxImages, setImages, startBatches, destinationOf],
  );

  const screenFiles = useFileScreening(extensions, maxFileSize);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      const files = Array.from(input.files ?? []);
      input.value = '';
      if (files.length === 0) return;
      if (screen) {
        const { valid, rejected } = await screen(files, input);
        handleFilesSelected(valid, rejected);
        return;
      }
      const validFiles = await screenFiles(files);
      if (validFiles.length) handleFilesSelected(validFiles);
    },
    [handleFilesSelected, screen, screenFiles],
  );

  const { dragActive, handleDrag, handleDrop } = useDropZone(
    useCallback(
      async (files: File[]) => {
        const validFiles = await screenFiles(files);
        if (validFiles.length > 0) handleFilesSelected(validFiles);
      },
      [screenFiles, handleFilesSelected],
    ),
  );

  const handleUploadImages = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  const handleUploadFolders = useCallback(() => {
    folderInputRef.current?.click();
  }, []);

  const handleCloseUploadList = useCallback(() => {
    const allCompleted = uploadFiles.every(
      (f) => f.status === 'success' || f.status === 'error' || f.status === 'cancelled',
    );
    if (allCompleted) {
      setUploadFiles([]);
      hasStartedUpload.current = false;
    }
  }, [uploadFiles]);

  const cancelUploads = useCallback((ids: string[]) => {
    setUploadFiles((prev) => {
      const next = prev.map((f) => {
        if (!ids.includes(f.id) || (f.status !== 'pending' && f.status !== 'uploading')) return f;
        cancelledIdsRef.current.add(f.id);
        return { ...f, status: 'cancelled' as const };
      });
      return next.every((f) => f.status === 'cancelled') ? [] : next;
    });
  }, []);

  const dismissUploadList = useCallback(() => {
    setUploadFiles((prev) => {
      for (const f of prev) {
        if (f.status === 'pending' || f.status === 'uploading') cancelledIdsRef.current.add(f.id);
      }
      return [];
    });
    hasStartedUpload.current = false;
  }, []);

  const clearUploadFiles = useCallback(() => {
    setUploadFiles([]);
    setUploadedFilesData([]);
    hasStartedUpload.current = false;
    pendingUploadsRef.current = 0;
    hasCalledOnAllCompletedRef.current = false;
    uploadedFilesDataRef.current = [];
  }, []);

  const retryUpload = useCallback(
    (uploadFileId: string) => {
      const uploadFile = uploadFiles.find((f) => f.id === uploadFileId);
      if (!uploadFile || uploadFile.status !== 'error' || !uploadFile.file) {
        return;
      }

      setUploadFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFileId ? { ...f, status: 'pending' as const, error: undefined } : f,
        ),
      );

      startBatches([{ file: uploadFile.file, id: uploadFileId }]);
    },
    [uploadFiles, startBatches],
  );

  const retryAllFailed = useCallback(() => {
    const filesToRetry = uploadFiles
      .filter((f) => f.status === 'error')
      .map((f) => ({ file: f.file, id: f.id }))
      .filter((item): item is { file: File; id: string } => Boolean(item.file));
    if (filesToRetry.length === 0) return;

    setUploadFiles((prev) =>
      prev.map((f) =>
        f.status === 'error' ? { ...f, status: 'pending' as const, error: undefined } : f,
      ),
    );

    startBatches(filesToRetry);
  }, [uploadFiles, startBatches]);

  const isUploading = uploadFiles.some((f) => f.status === 'pending' || f.status === 'uploading');

  const abortUploads = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    const serverData = uploadedFilesDataRef.current;
    // The store is read directly so the abort does not close over stale state
    useUploadedImagesStore.getState().setImages((prev) =>
      prev.flatMap((img) => {
        if (!img.uploading) return [img];
        const match = serverData.find((s) => s.originalName === img.name);
        return match
          ? [
              {
                ...img,
                uploading: false,
                serverId: match.id,
                serverUrl: match.fileUrl,
                serverKey: match.key,
              },
            ]
          : [];
      }),
    );
    setUploadFiles([]);
    pendingUploadsRef.current = 0;
    hasCalledOnAllCompletedRef.current = false;
    uploadedFilesDataRef.current = [];
  }, []);

  useUploadStoreSync({
    isUploading,
    abortUploads,
    serverDataRef: uploadedFilesDataRef,
    setImages,
  });

  const isAllCompleted =
    uploadFiles.length > 0 &&
    uploadFiles.every(
      (f) => f.status === 'success' || f.status === 'error' || f.status === 'cancelled',
    );
  const failedUploads = uploadFiles.filter((f) => f.status === 'error');
  const hasFailedUploads = failedUploads.length > 0;
  const selectedImages = images.filter((img) => img.selected);

  return {
    uploadFiles,
    uploadedFilesData,
    images,
    selectedImages,
    dragActive,
    imageInputRef,
    folderInputRef,
    handleFileChange,
    handleDrag,
    handleDrop,
    handleUploadImages,
    handleUploadFolders,
    handleCloseUploadList,
    cancelUploads,
    dismissUploadList,
    handleFilesSelected,
    clearUploadFiles,
    clearImages,
    removeImage,
    toggleImageSelect,
    retryUpload,
    retryAllFailed,
    abortUploads,
    isUploading,
    isAllCompleted,
    failedUploads,
    hasFailedUploads,
  };
}
