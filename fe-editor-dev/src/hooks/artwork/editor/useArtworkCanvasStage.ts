'use client';

import { useMemo, useRef, useState } from 'react';
import type Konva from 'konva';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useArtworkTextEditing } from '@/hooks/artwork/editor/useArtworkTextEditing';
import { useArtworkMeshWarp } from '@/hooks/artwork/editor/useArtworkMeshWarp';
import { useArtworkLayerDrag } from '@/hooks/artwork/editor/useArtworkLayerDrag';
import { useArtworkActiveLayout } from '@/hooks/artwork/editor/useArtworkActiveLayout';
import { getRotateCcwKonvaIcon, loadRotateCcwKonvaIcon } from '@/lib/editor/loadRotateCcwKonvaIcon';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useEffect } from 'react';

const EMPTY_BOARD: ArtworkLayoutItem = {
  id: '__empty__',
  name: '',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 800,
  height: 600,
  zCoordinate: 0,
  hidden: false,
  locked: false,
  background: {
    mode: 'transparent',
    customColorHex: '#000000',
    customOpacity: 100,
    customMode: 'solid',
    customGradient: {
      start: { color: '#FFFFFF', opacity: 100 },
      end: { color: '#000000', opacity: 100 },
    },
  },
};

export type ViewportSize = { width: number; height: number };

export function useArtworkCanvasStage(
  layouts: readonly ArtworkLayoutItem[],
  selectedLayerIds: string[],
  primarySelectedLayerId: string | null,
  placeholderToolbarRef?: React.RefObject<HTMLDivElement | null>,
  dynamicToolbarRef?: React.RefObject<HTMLDivElement | null>,
  onLayerDragCommit?: (movedLayerIds: string[]) => void,
) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const objectToolbarRef = useRef<HTMLDivElement | null>(null);
  const overlayLayerRef = useRef<Konva.Layer | null>(null);
  const lastMousePos = useRef({ x: -1, y: -1 });
  const suppressNextBoardClickRef = useRef(false);
  const [rotateIcon, setRotateIcon] = useState<HTMLImageElement | null>(() =>
    getRotateCcwKonvaIcon(),
  );

  const optimisticSelectedLayerId = useArtworkEditorStore((s) => s.optimisticSelectedLayerId);
  const setOptimisticSelectedLayerId = useArtworkEditorStore((s) => s.setOptimisticSelectedLayerId);

  // Track global pointer position for caret placement on double-click edit.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useEffect(() => {
    const icon = loadRotateCcwKonvaIcon(() => setRotateIcon(getRotateCcwKonvaIcon()));
    if (icon) setRotateIcon(icon);
  }, []);

  // Resolve active board = layout containing the primary selected layer.
  const activeBoard = useArtworkActiveLayout(layouts, primarySelectedLayerId);

  // Single-instance hooks — search across all layouts.
  const boardForHooks = activeBoard ?? EMPTY_BOARD;
  const meshWarp = useArtworkMeshWarp({
    board: boardForHooks,
    allLayouts: layouts,
    primarySelectedLayerId,
  });
  const textEditing = useArtworkTextEditing({
    board: boardForHooks,
    allLayouts: layouts,
    primarySelectedLayerId,
    suppressNextBoardClickRef,
    lastMousePos,
    onExitTransformBeforeEdit: meshWarp.exitTransformBeforeEdit,
    onExitWaveTransformBeforeEdit: meshWarp.exitWaveTransformBeforeEdit,
    onExitWrapTransformBeforeEdit: meshWarp.exitWrapTransformBeforeEdit,
  });
  const layerDrag = useArtworkLayerDrag({
    selectedLayerIds,
    stageRef,
    toolbarRef,
    objectToolbarRef,
    placeholderToolbarRef,
    dynamicToolbarRef,
    meshTextLayer: meshWarp.meshTextLayer,
    overlayLayerRef,
    onCommit: onLayerDragCommit,
  });

  const { resetAllToolbarDeltas: resetLayerDragToolbarDeltas } = layerDrag;

  // Multi-selected layers grouped by layout.
  const multiSelectedLayersByLayout = useMemo(() => {
    const map = new Map<string, SelectableArtworkLayer[]>();
    if (selectedLayerIds.length < 2) return map;
    for (const layout of layouts) {
      const layers = (layout.layers ?? []).filter(
        (layer): layer is SelectableArtworkLayer =>
          isSelectableArtworkLayer(layer) && selectedLayerIds.includes(String(layer.id)),
      );
      if (layers.length > 0) map.set(layout.id, layers);
    }
    return map;
  }, [layouts, selectedLayerIds]);

  const isMultiSelection =
    Array.from(multiSelectedLayersByLayout.values()).reduce(
      (sum, layers) => sum + layers.length,
      0,
    ) > 1;

  return useMemo(
    () => ({
      stageRef,
      toolbarRef,
      objectToolbarRef,
      overlayLayerRef,
      lastMousePos,
      suppressNextBoardClickRef,
      optimisticSelectedLayerId,
      setOptimisticSelectedLayerId,
      rotateIcon,
      activeBoard,
      boardForHooks,
      textEditing,
      meshWarp,
      layerDrag,
      resetLayerDragToolbarDeltas,
      multiSelectedLayersByLayout,
      isMultiSelection,
    }),
    [
      optimisticSelectedLayerId,
      setOptimisticSelectedLayerId,
      rotateIcon,
      activeBoard,
      boardForHooks,
      textEditing,
      meshWarp,
      layerDrag,
      resetLayerDragToolbarDeltas,
      multiSelectedLayersByLayout,
      isMultiSelection,
    ],
  );
}
