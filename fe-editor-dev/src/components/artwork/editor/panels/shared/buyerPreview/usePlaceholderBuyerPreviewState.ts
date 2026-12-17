'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import {
  PERSONALIZE_PHOTO_EFFECTS,
  PERSONALIZE_PHOTO_TOOLS,
  type PersonalizePhotoEffectId,
} from '@/constants/artworkPersonalize.constants';
import { CORRUPT_IMAGE_MESSAGE, validateImageFile } from '@/lib/artwork/imageUploadValidation';
import { createLatestTokens } from '@/lib/artwork/latestTokens';
import { readConfigStringList } from '@makeit-pod/core/personalization/library';
import { validateVectorFile } from '@/lib/artwork/vectorUploadValidation';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { withPreviewSource } from '@/lib/artwork/previewSource';
import { resolvePreviewLayers } from './resolvePreviewLayers';
import { useVectorColorPreview } from './useDynamicBuyerPreviewState';
import { type PhotoEffectsSource, usePhotoEffectsPreview } from './usePhotoEffectsPreview';

type SourceSize = { width: number; height: number };

const INVALID_SVG_MESSAGE = 'Could not display this vector. The file may not be a valid SVG.';
const claimLatestUpload = createLatestTokens();

export function usePlaceholderBuyerPreviewState(
  layout: ArtworkLayoutItem,
  layer: ArtworkImageLayer | ArtworkVectorLayer,
) {
  const isVector = isArtworkVectorLayer(layer);
  const config = layer.config;
  const layerSrc = config?.testedWithImage === true ? (layer.src ?? null) : null;
  const allowUpload = config?.allowUpload !== false;

  // The buyer's file and its size, measured where it is set.
  const [blob, setBlob] = useState<{ url: string; file: File; size: SourceSize | null } | null>(
    null,
  );
  const [removedSrc, setRemovedSrc] = useState<string | null>(null);
  const blobRef = useRef<string | null>(null);

  const replaceBlob = useCallback(
    (next: { url: string; file: File; size: SourceSize | null } | null) => {
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
      blobRef.current = next?.url ?? null;
      setBlob(next);
    },
    [],
  );

  const layerId = layer.id;
  useEffect(
    () => () => {
      claimLatestUpload(layerId).finish();
      replaceBlob(null);
    },
    [layerId, replaceBlob],
  );

  const uploadedSrc = blob?.url ?? (layerSrc !== null && layerSrc !== removedSrc ? layerSrc : null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!allowUpload) return;
      const result = isVector ? validateVectorFile(file) : validateImageFile(file);
      if (!result.ok) {
        toast.danger(result.message);
        return;
      }
      const ticket = claimLatestUpload(layerId);
      const objectUrl = URL.createObjectURL(file);
      const vector = isVector ? await inspectVectorSource(objectUrl) : null;
      const size = isVector ? (vector?.size ?? null) : await inspectImageSource(objectUrl);
      if (isVector ? vector === null : size === null) {
        URL.revokeObjectURL(objectUrl);
        if (ticket.isLatest()) toast.danger(isVector ? INVALID_SVG_MESSAGE : CORRUPT_IMAGE_MESSAGE);
        ticket.finish();
        return;
      }
      if (!ticket.isLatest()) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      replaceBlob({ url: objectUrl, file, size });
      ticket.finish();
    },
    [allowUpload, isVector, layerId, replaceBlob],
  );

  const handleRemove = useCallback(() => {
    if (!allowUpload) return;
    replaceBlob(null);
    setRemovedSrc(layerSrc);
  }, [allowUpload, layerSrc, replaceBlob]);

  const effectIds = useMemo(() => readConfigStringList(config, 'photoEffects'), [config]);
  const effectOptions = useMemo(
    () =>
      PERSONALIZE_PHOTO_EFFECTS.filter((option) =>
        effectIds.includes(option.id as PersonalizePhotoEffectId),
      ),
    [effectIds],
  );
  const allowPhotoUpload = !isVector && allowUpload;
  const applyEffects = allowPhotoUpload && config?.applyEffects === true;
  const applyTools = allowPhotoUpload && config?.applyTools === true;
  const showEffects = applyEffects && effectOptions.length === PERSONALIZE_PHOTO_EFFECTS.length;
  const [effectId, setEffectId] = useState<string | null>(null);
  const activeEffect =
    effectOptions.find((option) => option.id === effectId) ?? effectOptions[0] ?? null;
  const activeEffectId = activeEffect?.id ?? null;
  const appliedEffectId: PersonalizePhotoEffectId | null = applyEffects ? activeEffectId : null;
  const appliedToolId = applyTools
    ? (PERSONALIZE_PHOTO_TOOLS.find((option) => option.id === config?.photoTool)?.id ?? null)
    : null;

  const photoSource = useMemo<PhotoEffectsSource>(() => {
    if (isVector || uploadedSrc === null) return null;
    return { url: uploadedSrc, file: blob?.url === uploadedSrc ? blob.file : null };
  }, [isVector, uploadedSrc, blob]);
  const photo = usePhotoEffectsPreview(photoSource, appliedEffectId, appliedToolId);

  const color = useVectorColorPreview(layer);

  const previewLayers = useMemo<ArtworkPersistedLayer[]>(() => {
    let next: ArtworkImageLayer | ArtworkVectorLayer = layer;
    const shownSrc = photo.processed?.url ?? uploadedSrc;
    if (shownSrc !== (layer.src ?? null)) {
      next = {
        ...withPreviewSource(
          next,
          shownSrc ?? undefined,
          photo.processed ? photo.processed.size : (blob?.size ?? null),
        ),
        config: { ...next.config, testedWithImage: shownSrc !== null },
      };
    }
    return resolvePreviewLayers(layout, color.applyColor(next));
  }, [layout, layer, uploadedSrc, blob, photo.processed, color.applyColor]);

  return {
    isVector,
    allowUpload,
    uploadedSrc,
    handleFile,
    handleRemove,
    showEffects,
    effectOptions,
    activeEffectId,
    setEffectId,
    color,
    previewLayers,
    photo,
  };
}
