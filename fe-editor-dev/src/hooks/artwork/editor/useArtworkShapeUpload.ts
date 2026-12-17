'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import {
  artworkAssetsControllerDeleteMutation,
  uploadArtworkAssetsMutation,
} from '@/lib/api/@tanstack/react-query.gen';
import { stageFiles } from '@/lib/services/upload.service';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { fitWrapHeightScale } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';
import { extractOutlineFromFile } from '@/lib/artwork/warpText/wrap/outlineExtraction';
import { outlineToThumbnailDataUrl } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/shapeOutline';
import type {
  ArtworkTextWrapWarpPayload,
  WrapUploadedShape,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

/**
 * Orchestrate the Wrap Text "Upload Shape" flow (US-07D AC4/AC5, EC-17..EC-21).
 *
 * `uploadShape(file)`:
 *   1. Presign + PUT the file to storage, then POST its key to
 *      `/api/artwork/{artworkId}/assets/shapes/upload` to persist the asset
 *      and obtain `{ id, media.fileUrl, media.fileName }`.
 *      `artworkId` comes from the route (`artwork/editor/:id`); on the create
 *      route (no id yet) the upload is refused — the new API requires an
 *      existing artwork to attach assets to.
 *   2. Extract the 6-knot outline on the client (potrace for PNG, SVG parse for
 *      SVG). On `OutlineNotDetectedError` (EC-19) the just-uploaded asset is
 *      rolled back via DELETE and a toast is shown; the layer is left intact.
 *   3. Store `{ knots, name, fileUrl, assetId }` on the layer's
 *      `warp.payload.uploadedShape` and commit a canvas snapshot (undo step).
 *
 * `deleteShape()`:
 *   Clears `uploadedShape` from the layer (canvas reverts to Bow Tie per AC4)
 *   and fire-and-forgets a DELETE on the backend asset. `affectedLayerCount` is
 *   logged when > 0 (per-layer scope today; flag for review if a shape gallery
 *   is introduced later).
 */
export function useArtworkShapeUpload() {
  const { selectedTextLayer, updateTextWarp, updateTextBounds } = useArtworkTextPropertyActions();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const artworkId = useArtworkRouteId();

  const uploadMutation = useMutation({
    ...uploadArtworkAssetsMutation(),
  });
  const deleteMutation = useMutation({
    ...artworkAssetsControllerDeleteMutation(),
  });

  const uploadShape = useCallback(
    async (file: File): Promise<void> => {
      const layer = selectedTextLayer;
      if (!layer || layer.warp.type !== 'wrap') return;
      const payload = layer.warp.payload as ArtworkTextWrapWarpPayload;

      setUploadError(null);
      setIsUploading(true);
      let assetId: number | null = null;
      try {
        // The asset endpoints live under /api/artwork/{id}/assets/... — assets
        // can only attach to an artwork that already has a server id.
        if (!artworkId) throw new Error('Save the artwork before uploading a shape.');
        const response = await uploadMutation.mutateAsync({
          body: { files: await stageFiles('shape', [file]) },
          path: { artworkId },
          query: { type: 'shape' },
        });
        const result = response.data?.[0];
        if (!result) throw new Error('Upload returned no asset.');
        assetId = result.asset.id;
        const fileUrl = result.asset.media.fileUrl;
        const name = result.asset.media.fileName || file.name;
        const mimeType = result.asset.media.mimeType;

        // First pass: extract at the current layer width to get the shape's
        // aspect ratio. This is needed to compute the final layer dimensions
        // that match the shape's proportions.
        const { aspectRatio } = await extractOutlineFromFile(file, layer.width, layer.font.size);

        const MIN_DIM = 20;
        let newWidth = layer.width;
        let newHeight = Math.round(newWidth / (aspectRatio || 1));
        if (newHeight < MIN_DIM) {
          newHeight = MIN_DIM;
          newWidth = Math.round(newHeight * (aspectRatio || 1));
        }
        if (newWidth < MIN_DIM) newWidth = MIN_DIM;

        // Second pass: extract the outline at the final dimensions so the
        // polygon fills the layer bounds. Font size stays the same — the
        // envelope stretches text to fill the shape regardless.
        const { outline: finalOutline, knots: finalKnots } = await extractOutlineFromFile(
          file,
          newWidth,
          newHeight,
        );

        const uploadedShape: WrapUploadedShape = {
          outline: finalOutline,
          knots: finalKnots,
          name,
          fileUrl,
          mimeType,
          thumbnailDataUrl: outlineToThumbnailDataUrl(finalOutline),
          assetId: String(assetId),
        };
        if (newWidth !== layer.width || newHeight !== layer.height) {
          updateTextBounds({ width: newWidth, height: newHeight });
        }
        updateTextWarp({
          type: 'wrap',
          payload: {
            preset: 'custom',
            curve: payload.curve,
            mode: 'transform',
            customKnots: undefined,
            uploadedShape,
          },
        });
        useArtworkEditorStore.getState().commitCanvas();
      } catch (error) {
        if (error instanceof OutlineNotDetectedError) {
          // EC-19: outline not detectable. Roll back the just-created asset so
          // the backend does not accumulate orphaned shapes.
          if (assetId !== null && artworkId !== null) {
            void deleteMutation
              .mutateAsync({ path: { artworkId, id: assetId } })
              .catch((e) => console.warn('Rollback delete failed:', e));
          }
          setUploadError(error.message);
          toast.error(error.message);
        } else {
          const msg = error instanceof Error ? error.message : 'Shape upload failed.';
          setUploadError(msg);
          toast.error(msg);
        }
        // Re-throw so the modal keeps the error row open.
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    [
      selectedTextLayer,
      updateTextWarp,
      updateTextBounds,
      uploadMutation,
      deleteMutation,
      artworkId,
    ],
  );

  const deleteShape = useCallback(async (): Promise<void> => {
    const layer = selectedTextLayer;
    if (!layer || layer.warp.type !== 'wrap') return;
    const payload = layer.warp.payload as ArtworkTextWrapWarpPayload;
    const uploaded = payload.uploadedShape;
    if (!uploaded) return;

    const next: ArtworkTextWrapWarpPayload = {
      preset: 'bow-tie',
      curve: payload.curve,
      mode: 'normal',
      customKnots: undefined,
      uploadedShape: null,
    };
    const heightScale = fitWrapHeightScale(next, layer.width, layer.height, layer.font.size);
    updateTextWarp({ type: 'wrap', payload: { ...next, heightScale } });
    useArtworkEditorStore.getState().commitCanvas();

    if (uploaded.assetId && artworkId) {
      const id = Number(uploaded.assetId);
      if (Number.isFinite(id)) {
        void deleteMutation
          .mutateAsync({ path: { artworkId, id } })
          .then((res) => {
            const affected = res?.data?.affectedLayerCount ?? 0;
            if (affected > 0) {
              console.warn(
                `Shape delete affected ${affected} layer(s). ` +
                  'Per-layer scope assumed today; revisit if a shape gallery is introduced.',
              );
            }
          })
          .catch((e) => console.warn('Shape delete failed:', e));
      }
    }
  }, [selectedTextLayer, updateTextWarp, deleteMutation, artworkId]);

  return { uploadShape, deleteShape, isUploading, uploadError };
}
