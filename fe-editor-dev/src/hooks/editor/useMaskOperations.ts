import { useCallback, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import {
  masksControllerFindAllInfiniteOptions,
  masksControllerFindAllInfiniteQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { Masks } from '@/lib/api';
import type { MaskData } from '@makeit-pod/core/mockup/model/mockup';
import { uploadFile } from '@/lib/services/upload.service';
import { RASTER_EXTENSIONS } from '@/constants/upload.constant';
import { uploadRejectionMessage, validateUploadFile } from '@/utils/uploadValidation.util';

const SHAPE_LIMIT = 20;
const MASK_IMAGE = { extensions: RASTER_EXTENSIONS };

interface MaskLibraryItem {
  id: number;
  value: string;
  type: string;
  name: string;
}

const getNextPageParam = (lastPage: unknown) => {
  const pagination = (lastPage as any)?.data?.pagination;
  if (pagination && pagination.currentPage < pagination.totalPages) {
    return pagination.currentPage + 1;
  }
  return undefined;
};

const toTitleCase = (value: string) =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

const getMaskAssetName = (value: string, fallback: string) => {
  try {
    const pathname = new URL(value).pathname;
    const rawName = pathname
      .split('/')
      .pop()
      ?.replace(/\.[^.]+$/, '');
    return rawName ? toTitleCase(rawName) : fallback;
  } catch {
    const rawName = value
      .split('/')
      .pop()
      ?.replace(/\.[^.]+$/, '');
    return rawName ? toTitleCase(rawName) : fallback;
  }
};

const getLibraryMaskName = (item: { id: number; value: string; type: string }) => {
  if (item.type === 'shape') {
    return getMaskAssetName(item.value, `Shape ${item.id}`);
  }

  if (item.type === 'image') {
    return getMaskAssetName(item.value, `Mask Image ${item.id}`);
  }

  return getMaskAssetName(item.value, `Mask PSD ${item.id}`);
};

const getMaskName = (maskType: MaskData['type'], src: string) => {
  if (maskType === 'shape') {
    return getMaskAssetName(src, 'Shape');
  }

  return maskType === 'image' ? 'Mask Image' : 'Mask PSD';
};

export function useMaskOperations() {
  const queryClient = useQueryClient();
  const printAreas = usePrintAreas();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);

  const [imageUploading, setImageUploading] = useState(false);
  const [psdUploading, setPsdUploading] = useState(false);

  // Shape tab — infinite scroll from API
  const {
    data: shapesData,
    isLoading: shapesLoading,
    fetchNextPage: fetchNextShapePage,
    hasNextPage: hasNextShapePage,
    isFetchingNextPage: isFetchingNextShapePage,
  } = useInfiniteQuery({
    ...masksControllerFindAllInfiniteOptions({
      query: { type: 'shape', limit: SHAPE_LIMIT },
    }),
    initialPageParam: 1,
    getNextPageParam,
  });

  // Image tab — infinite scroll from API
  const {
    data: imagesData,
    isLoading: imagesLoading,
    fetchNextPage: fetchNextImagePage,
    hasNextPage: hasNextImagePage,
    isFetchingNextPage: isFetchingNextImagePage,
  } = useInfiniteQuery({
    ...masksControllerFindAllInfiniteOptions({
      query: { type: 'image', limit: SHAPE_LIMIT },
    }),
    initialPageParam: 1,
    getNextPageParam,
  });

  // PSD tab — infinite scroll from API
  const {
    data: psdsData,
    isLoading: psdsLoading,
    fetchNextPage: fetchNextPsdPage,
    hasNextPage: hasNextPsdPage,
    isFetchingNextPage: isFetchingNextPsdPage,
  } = useInfiniteQuery({
    ...masksControllerFindAllInfiniteOptions({
      query: { type: 'PSD_file', limit: SHAPE_LIMIT },
    }),
    initialPageParam: 1,
    getNextPageParam,
  });

  const shapes = (shapesData?.pages ?? [])
    .flatMap((page) => (page as any)?.data?.data ?? [])
    .map((item: { id: number; value: string; type: string }) => ({
      ...item,
      name: getLibraryMaskName(item),
    })) as MaskLibraryItem[];

  const images = (imagesData?.pages ?? [])
    .flatMap((page) => (page as any)?.data?.data ?? [])
    .map((item: { id: number; value: string; type: string }) => ({
      ...item,
      name: getLibraryMaskName(item),
    })) as MaskLibraryItem[];

  const psds = (psdsData?.pages ?? [])
    .flatMap((page) => (page as any)?.data?.data ?? [])
    .map((item: { id: number; value: string; type: string }) => ({
      ...item,
      name: getLibraryMaskName(item),
    })) as MaskLibraryItem[];

  const selectedPrintArea = printAreas.find((pa) => pa.id === selectedPrintAreaId);

  const applyMask = useCallback(
    (mask: Omit<MaskData, 'name'> & { name?: string }) => {
      const state = useMockupEditorStore.getState();
      const selectedLayerType = state.selectedLayerType;

      if (selectedLayerType === 'mockup-image') {
        useMockupEditorStore.setState((s) => ({
          mockupImageTransform: {
            ...s.mockupImageTransform,
            masks: [
              {
                ...mask,
                name: mask.name ?? getMaskName(mask.type, mask.src),
              },
            ],
          },
          activeLeftPanelTab: 'layer',
          previewMask: null,
        }));
        return;
      }

      const targetId = selectedPrintAreaId || state.selectedPrintAreaId || printAreas[0]?.id;
      if (!targetId) return;

      setPrintAreas((prev) =>
        prev.map((pa) => {
          if (pa.id !== targetId) return pa;

          return {
            ...pa,
            masks: [
              {
                ...mask,
                name: mask.name ?? getMaskName(mask.type, mask.src),
              },
            ],
          };
        }),
      );

      useMockupEditorStore.setState({
        activeLeftPanelTab: 'layer',
        selectedPrintAreaId: targetId,
        selectedNodeId: targetId,
        isPrintAreaSelected: true,
        selectedLayerType: 'print-area',
        previewMask: null,
      });
    },
    [printAreas, selectedPrintAreaId, setPrintAreas],
  );

  const handleShapeApply = useCallback(
    (shape: MaskLibraryItem) => {
      applyMask({
        id: String(shape.id),
        name: shape.name,
        type: 'shape',
        src: shape.value,
      });
    },
    [applyMask],
  );

  const handleImageApply = useCallback(
    (item: MaskLibraryItem) => {
      applyMask({
        id: String(item.id),
        type: 'image',
        src: item.value,
      });
    },
    [applyMask],
  );

  const handlePsdApply = useCallback(
    (item: MaskLibraryItem) => {
      applyMask({
        id: String(item.id),
        type: 'PSD_file',
        src: item.value,
      });
    },
    [applyMask],
  );

  const handleFileUpload = useCallback(
    async (file: File, maskType: 'image' | 'PSD_file') => {
      // TODO(mask-psd): BE will expose a PSD→image convert API; until then PSD masks cannot be created.
      if (maskType === 'PSD_file') {
        toast.error('PSD masks are not available yet');
        return;
      }

      const rejection = await validateUploadFile('image', file, MASK_IMAGE);
      if (rejection) {
        toast.error(uploadRejectionMessage('image', rejection, MASK_IMAGE));
        return;
      }

      const setLoading = maskType === 'image' ? setImageUploading : setPsdUploading;
      setLoading(true);

      try {
        const { key } = await uploadFile('image', file, { variant: 'original' });
        if (!key) throw new Error('Upload failed: no key returned');

        const apiType = maskType;
        const createResult = await Masks.masksControllerCreate({
          body: { type: apiType, value: key },
          throwOnError: true,
        });
        const mask = (createResult as any)?.data?.data as { id: number; value: string };

        queryClient.invalidateQueries({
          queryKey: masksControllerFindAllInfiniteQueryKey({
            query: { type: apiType, limit: SHAPE_LIMIT },
          }),
        });

        applyMask({
          id: String(mask.id),
          type: maskType,
          src: mask.value,
        });
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [applyMask, queryClient],
  );

  return {
    // Shapes query
    shapes,
    shapesLoading,
    fetchNextPage: fetchNextShapePage,
    hasNextPage: hasNextShapePage,
    isFetchingNextPage: isFetchingNextShapePage,
    // Images query
    images,
    imagesLoading,
    fetchNextImagePage,
    hasNextImagePage,
    isFetchingNextImagePage,
    // PSDs query
    psds,
    psdsLoading,
    fetchNextPsdPage,
    hasNextPsdPage,
    isFetchingNextPsdPage,
    // Upload state
    imageUploading,
    psdUploading,
    // Selected print area
    selectedPrintArea,
    // Actions
    handleShapeApply,
    handleImageApply,
    handlePsdApply,
    handleFileUpload,
  };
}
