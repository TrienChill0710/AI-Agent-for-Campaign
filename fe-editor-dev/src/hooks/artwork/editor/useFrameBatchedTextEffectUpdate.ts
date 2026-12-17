'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  clearTextEffectPreview,
  updateTextEffectPreview,
  type ArtworkTextEffectKind,
} from '@/lib/artwork/textEffectPreview';

type Params<P extends object> = {
  enabled: boolean;
  layerIds?: readonly string[];
  kind?: ArtworkTextEffectKind;
  onUpdate: (patch: P) => void;
};

const ID_SEPARATOR = '\u001f';

export function useFrameBatchedTextEffectUpdate<P extends object>({
  enabled,
  layerIds,
  kind = 'pattern',
  onUpdate,
}: Params<P>) {
  const frameRef = useRef<number | null>(null);
  const pendingPatchRef = useRef<P | null>(null);
  const interactionPatchRef = useRef<P | null>(null);
  const clearFrameRef = useRef<number | null>(null);

  const idsKey = layerIds && layerIds.length > 0 ? layerIds.join(ID_SEPARATOR) : '';
  const targetIds = useMemo(() => (idsKey ? idsKey.split(ID_SEPARATOR) : []), [idsKey]);
  const targetIdsRef = useRef(targetIds);
  targetIdsRef.current = targetIds;
  const isPreviewing = enabled && targetIds.length > 0;

  const flush = useCallback(() => {
    if (frameRef.current != null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    const patch = interactionPatchRef.current;
    pendingPatchRef.current = null;
    interactionPatchRef.current = null;
    if (patch) {
      onUpdate(patch);
    }
    if (isPreviewing) {
      const ids = targetIdsRef.current;
      if (clearFrameRef.current != null) cancelAnimationFrame(clearFrameRef.current);
      // Keep the transient value through the store notification so the canvas cannot
      // briefly fall back to the pre-gesture value before the committed layer arrives.
      clearFrameRef.current = requestAnimationFrame(() => {
        clearFrameRef.current = null;
        for (const id of ids) clearTextEffectPreview(id, kind);
      });
    }
  }, [isPreviewing, kind, onUpdate]);

  const updateLive = useCallback(
    (patch: P) => {
      if (!isPreviewing) {
        onUpdate(patch);
        return;
      }
      if (clearFrameRef.current != null) {
        cancelAnimationFrame(clearFrameRef.current);
        clearFrameRef.current = null;
      }

      pendingPatchRef.current = {
        ...pendingPatchRef.current,
        ...patch,
      };
      interactionPatchRef.current = {
        ...interactionPatchRef.current,
        ...patch,
      };
      if (frameRef.current != null) return;

      const publishOnFrame: FrameRequestCallback = () => {
        frameRef.current = null;
        const pendingPatch = pendingPatchRef.current;
        pendingPatchRef.current = null;
        if (!pendingPatch) return;
        for (const id of targetIdsRef.current) updateTextEffectPreview(id, kind, pendingPatch);
      };
      frameRef.current = requestAnimationFrame(publishOnFrame);
    },
    [isPreviewing, kind, onUpdate],
  );

  useEffect(() => {
    return () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (clearFrameRef.current != null) cancelAnimationFrame(clearFrameRef.current);
      frameRef.current = null;
      clearFrameRef.current = null;
      pendingPatchRef.current = null;
      interactionPatchRef.current = null;
      if (enabled) {
        for (const id of targetIds) clearTextEffectPreview(id, kind);
      }
    };
  }, [enabled, kind, targetIds]);

  return { updateLive, flush };
}
