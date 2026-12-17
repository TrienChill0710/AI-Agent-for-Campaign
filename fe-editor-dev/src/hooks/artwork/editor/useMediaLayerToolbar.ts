'use client';

import { useCallback, useRef } from 'react';
import { useBlobUrlLifecycle } from '@/hooks/artwork/editor/useBlobUrlLifecycle';
import {
  useArtworkEditorStore,
  selectLayerHidden,
  selectLayerLocked,
} from '@/stores/artworkEditorStore';
import { confirmSharedLibraryRemoval } from '@/lib/artwork/assignChooserAsset';
import toast from '@/components/system/Toast/Toast';
import { buildLayerMoreActions } from '@/components/artwork/editor/toolbars/shared/buildLayerMoreActions';
import type { ObjectMoreMenuActions } from '@/components/artwork/editor/toolbars/shared/ObjectMoreMenu';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkAssetLayerFields } from '@makeit-pod/core/artwork/queries/artworkAssetUsage';
import { findLayerContextInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import {
  discardTestAsset,
  prepareTestAssetFile,
  resetTestAssetLayer,
  uploadTestAssetToLayer,
  type MediaToolbarPlaceholderConfig,
} from '@/lib/artwork/assets/testAsset';
import { fitLayerToLayout } from '@/lib/artwork/fitLayerToLayout';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/** US-12H §2: "Add to mask" chỉ eligible cho VECTOR layer ở ROOT level (không nằm trong group/mask). */
function isVectorEligibleForAddToMask(layerId: string, layoutId: string): boolean {
  const found = findLayerContextInLayout(
    artworkLayerSet,
    useArtworkEditorStore.getState().layoutItems,
    layoutId,
    layerId,
  );
  return Boolean(
    found && isArtworkVectorLayer(found.context.layer) && found.context.ancestors.length === 0,
  );
}

export type { MediaToolbarPlaceholderConfig };

export interface MediaToolbarDynamicConfig {
  /** config flag for dynamic custom, e.g. 'customDynamicImage' or 'library' */
  flag: string;
  originalSrcKey?: string;
  clearKeys: string[];
  resetFields?: Record<string, unknown>;
  hasCustom?: (layer: { config?: Record<string, unknown> }) => boolean;
}

export interface UseMediaLayerToolbarOptions {
  selectedLayer: {
    id: string;
    src?: string;
    artworkAssetId?: number;
    config?: Record<string, unknown>;
    locked?: boolean;
    hidden?: boolean;
  };
  activeLayoutId: string;
  primarySelectedLayerId: string | null;
  placeholder: MediaToolbarPlaceholderConfig;
  dynamic: MediaToolbarDynamicConfig;
  onDelete: () => void;
  onCopy: () => void;
  onPaste: () => void;
  canPaste: boolean;
  onDuplicate: () => void;
  reorderLayer: (
    layoutId: string,
    layerId: string,
    position: 'front' | 'forward' | 'backward' | 'back',
  ) => void;
}

export function useMediaLayerToolbar(options: UseMediaLayerToolbarOptions) {
  const {
    selectedLayer,
    activeLayoutId,
    primarySelectedLayerId,
    placeholder,
    dynamic,
    onDelete,
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    reorderLayer,
  } = options;

  const { createObjectUrl, revokeObjectUrl } = useBlobUrlLifecycle();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const hasTestAsset = selectedLayer?.config?.[placeholder.testedFlag] === true;

  const resetLayerAsset = useCallback(
    <TLayer extends ArtworkAssetLayerFields>(layer: TLayer): TLayer =>
      resetTestAssetLayer(placeholder, layer),
    [placeholder],
  );

  const handleUploadFile = useCallback(
    async (picked: File) => {
      if (!activeLayoutId || !primarySelectedLayerId || !selectedLayer) return;
      const blobUrls = { createObjectUrl, revokeObjectUrl };
      const prepared = await prepareTestAssetFile(placeholder, picked, blobUrls);
      if (!prepared) return;
      await uploadTestAssetToLayer(
        placeholder,
        { layoutId: activeLayoutId, layerId: primarySelectedLayerId },
        prepared,
        blobUrls,
      );
    },
    [
      activeLayoutId,
      primarySelectedLayerId,
      selectedLayer,
      placeholder,
      createObjectUrl,
      revokeObjectUrl,
    ],
  );

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      await handleUploadFile(file);
    },
    [handleUploadFile],
  );

  const handleRemoveTest = useCallback(() => {
    if (!activeLayoutId || !primarySelectedLayerId || !selectedLayer) return;
    const reset = resetLayerAsset(selectedLayer);
    if (reset.src !== selectedLayer.src) revokeObjectUrl(selectedLayer.src);
    useArtworkEditorStore.getState().updateLayerBounds(activeLayoutId, primarySelectedLayerId, {
      ...(placeholder.resetFields ?? {}),
      src: reset.src,
      ...(placeholder.deleteAsset ? { artworkAssetId: undefined } : {}),
      config: reset.config,
    });
    useArtworkEditorStore.getState().commitCanvas();
    discardTestAsset(placeholder, selectedLayer);
  }, [
    activeLayoutId,
    primarySelectedLayerId,
    selectedLayer,
    placeholder,
    resetLayerAsset,
    revokeObjectUrl,
  ]);

  const handleRemoveDynamic = useCallback(async () => {
    if (!activeLayoutId || !primarySelectedLayerId || !selectedLayer) return;
    const twins = await confirmSharedLibraryRemoval(
      'library',
      activeLayoutId,
      primarySelectedLayerId,
    );
    if (!twins) return;
    const store = useArtworkEditorStore.getState();
    const targets = [{ layoutId: activeLayoutId, layer: selectedLayer }, ...twins];
    for (const { layoutId, layer } of targets) {
      const config: Record<string, unknown> = { ...(layer.config ?? {}) };
      for (const key of dynamic.clearKeys) delete config[key];
      const originalSrc = dynamic.originalSrcKey
        ? ((layer.config?.[dynamic.originalSrcKey] as string | undefined) ?? layer.src)
        : undefined;
      if (originalSrc === undefined) delete config.src;
      store.updateLayerBounds(layoutId, layer.id, {
        ...(dynamic.resetFields ?? {}),
        src: originalSrc,
        config,
      });
    }
    store.commitCanvas();
  }, [activeLayoutId, primarySelectedLayerId, selectedLayer, dynamic]);

  // US-12H §2: "Add to mask" — chỉ eligible cho VECTOR layer root-level.
  const handleAddToMask = useCallback(() => {
    if (!activeLayoutId || !primarySelectedLayerId) return;
    if (!isVectorEligibleForAddToMask(primarySelectedLayerId, activeLayoutId)) return;
    const store = useArtworkEditorStore.getState();
    const layer = findLayerContextInLayout(
      artworkLayerSet,
      store.layoutItems,
      activeLayoutId,
      primarySelectedLayerId,
    )?.context.layer;
    if (!layer) return;

    const objectId = store.convertLayersToObject(
      activeLayoutId,
      [layer.id],
      [{ ...structuredClone(layer), xCoordinate: 0, yCoordinate: 0 }],
      layer.xCoordinate,
      layer.yCoordinate,
      layer.width,
      layer.height,
      'Mask group',
      'mask',
    );
    if (!objectId) return;
    store.commitCanvas();
    toast.success('Mask group created');
  }, [activeLayoutId, primarySelectedLayerId]);

  const isStoreLocked = useArtworkEditorStore((s) =>
    selectLayerLocked(s, s.primarySelectedLayerId),
  );
  const isStoreHidden = useArtworkEditorStore((s) =>
    selectLayerHidden(s, s.primarySelectedLayerId),
  );
  const isLocked = isStoreLocked || isNodeLocked(selectedLayer);
  const isHidden = isStoreHidden || isNodeHidden(selectedLayer);

  const buildMoreActions = useCallback((): ObjectMoreMenuActions => {
    // US-12H §2 eligibility: chỉ hiện "Add to mask" cho Vector root-level
    let onAddToMask: (() => void) | undefined = handleAddToMask;
    if (
      !(
        activeLayoutId &&
        primarySelectedLayerId &&
        isVectorEligibleForAddToMask(primarySelectedLayerId, activeLayoutId)
      )
    ) {
      onAddToMask = undefined;
    }

    return buildLayerMoreActions({
      onCopy,
      onPaste,
      canPaste,
      onDuplicate,
      onAddToMask,
      onDelete,
      reorderLayer,
      toggleLayerHidden: (layoutId, layerId) =>
        useArtworkEditorStore.getState().toggleLayerHidden(layoutId, layerId),
      toggleLayerLocked: (layoutId, layerId) =>
        useArtworkEditorStore.getState().toggleLayerLocked(layoutId, layerId),
      isHidden,
      isLocked,
      activeLayoutId,
      primarySelectedLayerId,
    });
  }, [
    onCopy,
    onPaste,
    canPaste,
    onDuplicate,
    onDelete,
    reorderLayer,
    isHidden,
    isLocked,
    activeLayoutId,
    primarySelectedLayerId,
    handleAddToMask,
  ]);

  const fitToLayout = useCallback(() => {
    if (!activeLayoutId || !primarySelectedLayerId) return;
    fitLayerToLayout(activeLayoutId, primarySelectedLayerId);
  }, [activeLayoutId, primarySelectedLayerId]);

  const shouldHide = isHidden;

  const hasDynamicAsset = dynamic.hasCustom
    ? dynamic.hasCustom(selectedLayer)
    : selectedLayer?.config?.[dynamic.flag] != null &&
      selectedLayer?.config?.[dynamic.flag] !== false;

  return {
    fileInputRef,
    openFilePicker,
    handleUploadFile,
    handleFileChange,
    handleRemoveTest,
    handleRemoveDynamic,
    fitToLayout,
    buildMoreActions,
    shouldHide,
    hasTestAsset,
    hasDynamicAsset,
  };
}
