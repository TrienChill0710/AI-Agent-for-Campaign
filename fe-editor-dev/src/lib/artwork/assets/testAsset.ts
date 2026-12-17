import toast from '@/components/system/Toast/Toast';
import {
  clearLayerUploading,
  markLayerUploading,
} from '@/hooks/artwork/editor/useLayerUploadStatus';
import { beginLayerUpload } from '@/lib/artwork/assets/layerUploadQueue';
import type { MediaLayerUploadResult } from '@/lib/artwork/assets/types';
import {
  isNamedByOwnSource,
  layerNameAfterSourceChange,
  layerNamePatch,
} from '@/lib/artwork/layerName';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { UploadKind } from '@/types/upload.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { uploadRejectionMessage, validateUploadFile } from '@/utils/uploadValidation.util';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { collectPageLayoutItems } from '@makeit-pod/core/artwork/pages/artworkPages';
import {
  isArtworkAssetReferenced,
  type ArtworkAssetLayerFields,
} from '@makeit-pod/core/artwork/queries/artworkAssetUsage';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';

export type TestAssetValidation = { ok: boolean; message?: string };

export type TestAssetLayer = ArtworkAssetLayerFields & { id: string };

export interface MediaToolbarPlaceholderConfig {
  testedFlag: string;
  originalSrcKey?: string;
  clearKeys: string[];
  validateFile: (file: File) => TestAssetValidation;
  uploadKind?: UploadKind;
  prepareFile?: (file: File) => Promise<File>;
  extraValidate?: (file: File, objectUrl: string) => Promise<TestAssetValidation>;
  upload?: (file: File) => Promise<MediaLayerUploadResult>;
  uploadFailedMessage?: string;
  applySource?: (
    layoutId: string,
    layer: SelectableArtworkLayer,
    uploaded: MediaLayerUploadResult,
  ) => void | Promise<void>;
  resetFields?: Record<string, unknown>;
  deleteAsset?: (artworkAssetId: number) => Promise<void>;
}

export interface BlobUrlHandlers {
  createObjectUrl: (file: File) => string;
  revokeObjectUrl: (url: string | undefined) => void;
}

export type TestAssetUploadOutcome = 'applied' | 'skipped' | 'failed';

export interface PreparedTestAsset {
  file: File;
  objectUrl?: string;
}

export function resetTestAssetLayer<TLayer extends ArtworkAssetLayerFields>(
  placeholder: MediaToolbarPlaceholderConfig,
  layer: TLayer,
): TLayer {
  const config: Record<string, unknown> = { ...(layer.config ?? {}) };
  for (const key of placeholder.clearKeys) delete config[key];
  const originalSrc = placeholder.originalSrcKey
    ? ((layer.config?.[placeholder.originalSrcKey] as string | undefined) ?? layer.src)
    : undefined;
  return {
    ...layer,
    ...(placeholder.resetFields ?? {}),
    src: originalSrc,
    artworkAssetId: undefined,
    config,
  };
}

export function discardTestAsset(
  placeholder: MediaToolbarPlaceholderConfig,
  layer: TestAssetLayer,
  keepId?: number,
): void {
  const { deleteAsset, testedFlag } = placeholder;
  const previousId = layer.artworkAssetId;
  if (
    !deleteAsset ||
    layer.config?.[testedFlag] !== true ||
    previousId === undefined ||
    previousId === keepId
  )
    return;
  const state = useArtworkEditorStore.getState();
  const stillUsed = collectPageLayoutItems(state).some(({ layoutItems }) =>
    isArtworkAssetReferenced(artworkLayerSet, layoutItems, previousId, layer.id),
  );
  if (stillUsed) return;
  deleteAsset(previousId)
    .then(() =>
      useArtworkEditorStore
        .getState()
        .clearArtworkAsset(previousId, (stale) => resetTestAssetLayer(placeholder, stale)),
    )
    .catch((e) => console.warn('Test asset delete failed:', e));
}

export function dropTestAssetUpload(
  placeholder: MediaToolbarPlaceholderConfig,
  uploaded: MediaLayerUploadResult,
  revokeObjectUrl: BlobUrlHandlers['revokeObjectUrl'],
): void {
  revokeObjectUrl(uploaded.src);
  if (uploaded.artworkAssetId === undefined) return;
  placeholder
    .deleteAsset?.(uploaded.artworkAssetId)
    .catch((e) => console.warn('Test asset delete failed:', e));
}

export async function prepareTestAssetFile(
  placeholder: MediaToolbarPlaceholderConfig,
  picked: File,
  { createObjectUrl, revokeObjectUrl }: BlobUrlHandlers,
): Promise<PreparedTestAsset | null> {
  const result = placeholder.validateFile(picked);
  if (!result.ok) {
    toast.danger(result.message ?? 'Invalid file');
    return null;
  }
  const file = placeholder.prepareFile ? await placeholder.prepareFile(picked) : picked;

  let objectUrl: string | undefined;
  if (placeholder.extraValidate) {
    objectUrl = createObjectUrl(file);
    const extra = await placeholder.extraValidate(file, objectUrl);
    if (!extra.ok) {
      revokeObjectUrl(objectUrl);
      toast.danger(extra.message ?? 'Invalid file');
      return null;
    }
  }

  if (placeholder.uploadKind) {
    const reason = await validateUploadFile(placeholder.uploadKind, file);
    if (reason) {
      if (objectUrl) revokeObjectUrl(objectUrl);
      toast.danger(uploadRejectionMessage(placeholder.uploadKind, reason));
      return null;
    }
  }

  return { file, objectUrl };
}

export async function uploadTestAssetToLayer(
  placeholder: MediaToolbarPlaceholderConfig,
  { layoutId, layerId }: { layoutId: string; layerId: string },
  prepared: PreparedTestAsset,
  { revokeObjectUrl }: Pick<BlobUrlHandlers, 'revokeObjectUrl'>,
): Promise<TestAssetUploadOutcome> {
  const { upload } = placeholder;
  const pending = beginLayerUpload(layerId);
  markLayerUploading(layerId);
  try {
    if (!upload) return 'skipped';
    let uploaded: MediaLayerUploadResult;
    try {
      uploaded = await upload(prepared.file);
    } catch (error) {
      console.warn('Test asset upload failed:', error);
      toast.danger(
        apiErrorMessage(
          error,
          placeholder.uploadFailedMessage ?? 'Upload failed. Please try again.',
        ),
      );
      return pending.isLatest() ? 'failed' : 'skipped';
    }
    if (!pending.isLatest()) {
      dropTestAssetUpload(placeholder, uploaded, revokeObjectUrl);
      return 'skipped';
    }

    await pending.apply(async () => {
      const current = findLayerInLayout(
        artworkLayerSet,
        useArtworkEditorStore.getState().layoutItems,
        layoutId,
        layerId,
      );
      if (!current) {
        dropTestAssetUpload(placeholder, uploaded, revokeObjectUrl);
        return;
      }
      const layer = current as TestAssetLayer;
      const config: Record<string, unknown> = {
        ...(layer.config ?? {}),
        [placeholder.testedFlag]: true,
      };
      if (placeholder.originalSrcKey && !config[placeholder.originalSrcKey]) {
        config[placeholder.originalSrcKey] = layer.src;
      }
      if (placeholder.applySource) await placeholder.applySource(layoutId, current, uploaded);
      const store = useArtworkEditorStore.getState();
      store.updateLayerBounds(layoutId, layerId, {
        ...(placeholder.applySource
          ? {}
          : {
              src: uploaded.src,
              naturalWidth: uploaded.naturalWidth,
              naturalHeight: uploaded.naturalHeight,
            }),
        ...(placeholder.deleteAsset ? { artworkAssetId: uploaded.artworkAssetId } : {}),
        ...(isNamedByOwnSource(current)
          ? layerNamePatch({ ...current, config }, layerNameAfterSourceChange(current))
          : { config }),
      });
      store.commitCanvas();
      revokeObjectUrl(layer.src);
      discardTestAsset(placeholder, layer, uploaded.artworkAssetId);
    });
    return 'applied';
  } finally {
    revokeObjectUrl(prepared.objectUrl);
    clearLayerUploading(layerId);
    pending.finish();
  }
}
