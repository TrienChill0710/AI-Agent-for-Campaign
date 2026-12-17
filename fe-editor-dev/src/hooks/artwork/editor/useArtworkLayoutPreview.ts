import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { captureLayoutSnapshot, getCachedLayoutSnapshot } from '@/lib/artwork/objectThumbnail';
import {
  computeAdjacentPosition,
  getBlockedDirections,
  nextLayoutNumber,
  useArtworkEditorStore,
  type ArtworkLayoutDirection,
} from '@/stores/artworkEditorStore';
import type { LayoutPreview } from '@/utils/artworkEditor.util';

export function useArtworkLayoutPreview(safeLayoutItems: ArtworkLayoutItem[]) {
  const [layoutPreview, setLayoutPreview] = useState<LayoutPreview | null>(null);
  const captureFrameRef = useRef<number | null>(null);

  const cancelCapture = useCallback(() => {
    if (captureFrameRef.current === null) return;
    cancelAnimationFrame(captureFrameRef.current);
    captureFrameRef.current = null;
  }, []);
  useEffect(() => cancelCapture, [cancelCapture]);

  const previewLayout = useCallback(
    (sourceBoard: ArtworkLayoutItem, direction: ArtworkLayoutDirection) => {
      cancelCapture();
      const blockedDirections = getBlockedDirections(sourceBoard, safeLayoutItems);
      if (blockedDirections.has(direction)) {
        setLayoutPreview(null);
        return;
      }

      const { layoutItems, camera } = useArtworkEditorStore.getState();
      const preview: LayoutPreview = {
        direction,
        rect: computeAdjacentPosition(sourceBoard, direction),
        title: `Layout #${nextLayoutNumber(layoutItems)}`,
        snapshot: getCachedLayoutSnapshot(sourceBoard, camera.zoom),
      };
      setLayoutPreview(preview);
      if (preview.snapshot) return;

      captureFrameRef.current = requestAnimationFrame(() => {
        captureFrameRef.current = null;
        const snapshot = captureLayoutSnapshot(sourceBoard.id, sourceBoard);
        if (!snapshot) return;
        setLayoutPreview((current) => (current === preview ? { ...preview, snapshot } : current));
      });
    },
    [cancelCapture, safeLayoutItems],
  );

  const clearLayoutPreview = useCallback(() => {
    cancelCapture();
    setLayoutPreview(null);
  }, [cancelCapture]);

  return { layoutPreview, previewLayout, clearLayoutPreview };
}
