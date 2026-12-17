'use client';

import type React from 'react';
import { useEffect } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  useCanvasDragState,
  type CanvasDragStore,
} from '@/hooks/artwork/editor/useCanvasDragPlacement';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import CanvasDropGuide from './CanvasDropGuide';

interface CanvasDropGuideLayerProps<T> {
  store: CanvasDragStore<T>;
  boards: ArtworkLayoutItem[];
  previewSrc?: (item: T) => string;
}

export default function CanvasDropGuideLayer<T>({
  store,
  boards,
  previewSrc,
}: CanvasDropGuideLayerProps<T>): React.ReactElement | null {
  const dragState = useCanvasDragState(store);
  const target = dragState?.target;
  const dropLayerId = target?.layer?.id ?? null;
  const setDropTargetLayerId = useArtworkEditorStore((s) => s.setDropTargetLayerId);

  useEffect(() => {
    if (!dropLayerId) return;
    setDropTargetLayerId(dropLayerId);
    return () => setDropTargetLayerId(null);
  }, [dropLayerId, setDropTargetLayerId]);

  if (!target) return null;

  const board = boards.find((item) => item.id === target.boardId);
  if (!board) return null;

  return (
    <CanvasDropGuide board={board} target={target} previewSrc={previewSrc?.(dragState.item)} />
  );
}
