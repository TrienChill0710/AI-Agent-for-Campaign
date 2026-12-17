'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import toast from '@/components/system/Toast/Toast';
import { artworkControllerImportPsdMutation } from '@/lib/api/@tanstack/react-query.gen';
import { ArtWork } from '@/lib/api/sdk.gen';
import type { UsePsdDto, UsePsdResponseDto } from '@/lib/api/types.gen';
import { stageFiles } from '@/lib/services/upload.service';
import { uploadRejectionMessage, validateUploadFile } from '@/utils/uploadValidation.util';
import {
  abortRequest,
  getDefaultTargetType,
  getRequestErrorMessage,
  hasAbortedRequestSignal,
  IMPORT_FAILED_TOAST_TITLE,
  IMPORT_LAYER_TARGETS,
  type ImportLayerItem,
  isAbortLikeError,
  waitForImportPrepareJob,
} from '@/utils/artworkImport.util';
import { useImportJobStatus } from './useImportJobStatus';
import { useImportLayerSelection } from './useImportLayerSelection';

export interface ParsedPsdFile {
  importId: string;
  fileName: string;
  fileSize: number;
  documentPreviewUrl: string | null;
  layers: ImportLayerItem[];
}

interface UseImportPsdParams {
  onImportCompleted?: () => void;
}

const getString = (value: unknown) => (typeof value === 'string' ? value : null);

const getNumber = (value: unknown) => (typeof value === 'number' ? value : null);

const getPreviewUrl = (value: unknown) => {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const url = (value as { url?: unknown }).url;
  return typeof url === 'string' ? url : null;
};

const flattenSupportedLayers = (
  nodes: unknown,
  documentPreviewUrl: string | null,
): ImportLayerItem[] => {
  if (!Array.isArray(nodes)) {
    return [];
  }

  return nodes.flatMap((node) => {
    if (typeof node !== 'object' || node === null) {
      return [];
    }

    const record = node as Record<string, unknown>;
    const children = flattenSupportedLayers(record.children, documentPreviewUrl);

    if (record.supported !== true) {
      return children;
    }

    const id = getNumber(record.id);
    const name = getString(record.name);

    if (id === null || name === null) {
      return children;
    }

    const previewUrl = getPreviewUrl(record.preview) ?? documentPreviewUrl;

    return [
      {
        id,
        name,
        previewUrl,
        targetType: getDefaultTargetType(record.defaultElementType),
        targetOptions: IMPORT_LAYER_TARGETS,
      },
      ...children,
    ];
  });
};

const buildParsedPsdFile = (
  response: UsePsdResponseDto,
  selectedFileName?: string | null,
): ParsedPsdFile => {
  const documentPreviewUrl = getPreviewUrl(response.documentPreview);

  return {
    importId: response.importId,
    fileName: selectedFileName ?? response.fileName,
    fileSize: response.fileSize,
    documentPreviewUrl,
    layers: flattenSupportedLayers(response.layerTree, documentPreviewUrl),
  };
};

export function useImportPsd({ onImportCompleted }: UseImportPsdParams = {}) {
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const usePsdAbortControllerRef = useRef<AbortController | null>(null);
  const importPsdAbortControllerRef = useRef<AbortController | null>(null);
  const isCancelingRequestsRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isStaging, setIsStaging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parsedPsd, setParsedPsd] = useState<ParsedPsdFile | null>(null);
  const layerSelection = useImportLayerSelection(parsedPsd?.layers ?? null);
  const importJob = useImportJobStatus();
  const resetLayerSelection = layerSelection.reset;

  const clearImportSelectionState = useCallback(() => {
    setSelectedFileName(null);
    setParsedPsd(null);
    resetLayerSelection();
    if (hiddenInputRef.current) {
      hiddenInputRef.current.value = '';
    }
  }, [resetLayerSelection]);

  const handleRequestError = useCallback((error: unknown, variables: unknown) => {
    if (
      isCancelingRequestsRef.current ||
      isAbortLikeError(error) ||
      hasAbortedRequestSignal(variables)
    ) {
      return;
    }

    toast.danger(IMPORT_FAILED_TOAST_TITLE, getRequestErrorMessage(error));
  }, []);

  const usePsdMutation = useMutation({
    mutationKey: ['use-psd'],
    mutationFn: async ({ body, signal }: { body: UsePsdDto; signal: AbortSignal }) => {
      const queued = await ArtWork.artworkControllerUsePsd({ body, signal, throwOnError: true });
      const { jobId } = queued.data.data;
      return waitForImportPrepareJob(async () => {
        const job = await ArtWork.artworkControllerGetUsePsdJob({
          path: { jobId },
          signal,
          throwOnError: true,
        });
        return job.data.data;
      }, signal);
    },
    onSuccess: (response, variables) => {
      const fileName = variables.body.fileName || response.fileName;
      setSelectedFileName(fileName);
      setParsedPsd(buildParsedPsdFile(response, fileName));
      resetLayerSelection();
    },
    onError: handleRequestError,
  });

  const importPsdMutation = useMutation({
    ...artworkControllerImportPsdMutation(),
    mutationKey: ['import-psd'],
    onSuccess: (response) => {
      importJob.trackImportJob(response.data.jobId);
      onImportCompleted?.();
    },
    onError: handleRequestError,
  });

  const processFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;

      const rejection = await validateUploadFile('psd', file);
      if (rejection) {
        toast.danger(uploadRejectionMessage('psd', rejection));
        return;
      }

      setSelectedFileName(file.name);
      setParsedPsd(null);
      resetLayerSelection();

      isCancelingRequestsRef.current = false;
      abortRequest(usePsdAbortControllerRef.current);
      const abortController = new AbortController();
      usePsdAbortControllerRef.current = abortController;

      const { signal } = abortController;
      try {
        setIsStaging(true);
        const staged = await stageFiles('psd', [file], { signal })
          .then(([first]) => first)
          .catch((error) => {
            handleRequestError(error, { signal });
            return null;
          })
          .finally(() => setIsStaging(false));
        if (staged) await usePsdMutation.mutateAsync({ body: staged, signal });
      } catch (error) {
        if (isAbortLikeError(error)) return;
      } finally {
        if (usePsdAbortControllerRef.current === abortController) {
          usePsdAbortControllerRef.current = null;
        }
      }
    },
    [handleRequestError, resetLayerSelection, usePsdMutation],
  );

  const handleBrowse = useCallback(() => {
    hiddenInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      await processFile(file);
    },
    [processFile],
  );

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      await processFile(event.dataTransfer.files?.[0]);
    },
    [processFile],
  );

  const { selectedLayers, getLayerTargetType } = layerSelection;

  const handleImportLayers = useCallback(async () => {
    if (!parsedPsd || selectedLayers.length === 0) {
      return;
    }

    const payloadLayers = selectedLayers.map((layer) => ({
      layerId: layer.id,
      elementType: getLayerTargetType(layer),
    }));

    isCancelingRequestsRef.current = false;
    abortRequest(importPsdAbortControllerRef.current);
    const abortController = new AbortController();
    importPsdAbortControllerRef.current = abortController;

    try {
      await importPsdMutation.mutateAsync({
        path: { importId: parsedPsd.importId },
        body: { selectedLayers: payloadLayers },
        signal: abortController.signal,
      });
    } catch (error) {
      if (isAbortLikeError(error)) return;
    } finally {
      if (importPsdAbortControllerRef.current === abortController) {
        importPsdAbortControllerRef.current = null;
      }
    }
  }, [getLayerTargetType, importPsdMutation, parsedPsd, selectedLayers]);

  const { cancelImportJob } = importJob;

  const reset = useCallback(() => {
    isCancelingRequestsRef.current = true;
    abortRequest(usePsdAbortControllerRef.current);
    abortRequest(importPsdAbortControllerRef.current);
    usePsdAbortControllerRef.current = null;
    importPsdAbortControllerRef.current = null;
    cancelImportJob();
    usePsdMutation.reset();
    importPsdMutation.reset();
    setIsDragging(false);
    clearImportSelectionState();
  }, [cancelImportJob, clearImportSelectionState, importPsdMutation, usePsdMutation]);

  return {
    hiddenInputRef,
    isDragging,
    isUploading: isStaging || usePsdMutation.isPending,
    isImporting: importPsdMutation.isPending || importJob.isTrackingImportJob,
    selectedFileName,
    parsedPsd,
    searchText: layerSelection.searchText,
    filteredLayers: layerSelection.filteredLayers,
    selectedLayerIds: layerSelection.selectedLayerIds,
    layerTargetTypes: layerSelection.layerTargetTypes,
    selectedLayerCount: layerSelection.selectedLayerCount,
    hasUnresolvedTargetType: layerSelection.hasUnresolvedTargetType,
    areAllVisibleLayersSelected: layerSelection.areAllVisibleLayersSelected,
    isSomeVisibleLayerSelected: layerSelection.isSomeVisibleLayerSelected,
    handleBrowse,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleSearchTextChange: layerSelection.handleSearchTextChange,
    handleLayerSelectionChange: layerSelection.handleLayerSelectionChange,
    handleSelectAllVisibleLayers: layerSelection.handleSelectAllVisibleLayers,
    handleLayerTargetTypeChange: layerSelection.handleLayerTargetTypeChange,
    handleImportLayers,
    reset,
  };
}
