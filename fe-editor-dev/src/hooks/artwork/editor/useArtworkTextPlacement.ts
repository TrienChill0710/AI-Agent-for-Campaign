'use client';

import { useCallback, useEffect, useState } from 'react';
import { insertTextLayer, measureDefaultText } from '@/lib/artwork/textInsertion';
import { PLAIN_TEXT_PRESET } from '@makeit-pod/core/artwork/insertion/textInsertion';
import { useArtworkEditorActions, useArtworkEditorStore } from '@/stores/artworkEditorStore';

export function useArtworkTextPlacement(viewportSize: { width: number; height: number }) {
  const { setActiveTool } = useArtworkEditorActions();
  const [isPlacingText, setIsPlacingText] = useState(false);

  // Plain text boxes hug the default text once it is measured (#632); measure on open so
  // the first insert already has it. A failed load keeps core's box.
  useEffect(() => {
    measureDefaultText().catch(() => {});
  }, []);

  const beginTextPlacement = useCallback(() => {
    setActiveTool('select');
    setIsPlacingText(true);
  }, [setActiveTool]);

  const cancelTextPlacement = useCallback(() => {
    setIsPlacingText(false);
  }, []);

  useEffect(() => {
    if (!isPlacingText) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        cancelTextPlacement();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlacingText, cancelTextPlacement]);

  const placeText = useCallback(
    (layoutId: string, x: number, y: number) => {
      const store = useArtworkEditorStore.getState();
      const board = store.layoutItems.find((item) => item.id === layoutId);
      if (!board) return null;

      const textLayerId = insertTextLayer({
        board,
        viewport: viewportSize,
        camera: store.camera,
        preset: PLAIN_TEXT_PRESET,
        dropPoint: { x, y },
      });
      if (!textLayerId) return null;

      setIsPlacingText(false);
      return textLayerId;
    },
    [viewportSize],
  );

  return {
    isPlacingText,
    beginTextPlacement,
    cancelTextPlacement,
    placeText,
  };
}
