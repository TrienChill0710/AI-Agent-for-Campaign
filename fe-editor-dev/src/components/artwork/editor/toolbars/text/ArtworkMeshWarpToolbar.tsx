'use client';

import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  getArtworkLayerKey,
  selectLayerLocked,
  selectLayerHidden,
  useArtworkEditorStore,
} from '@/stores/artworkEditorStore';
import type {
  ArtworkTextDistortWarpPayload,
  ArtworkTextWaveWarpPayload,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { FloatingArtworkTextToolbar } from '@/components/artwork/editor/toolbars/text/FloatingArtworkTextToolbar';
import FloatingToolbarShell from '@/components/artwork/editor/toolbars/shared/FloatingToolbarShell';
import WaveCurvePopover from '@/components/artwork/editor/toolbars/text/WaveCurvePopover';
import {
  computeRotatedAabbRect,
  TOOLBAR_GAP,
  useFloatingToolbarAnchor,
} from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import type { useArtworkMeshWarp } from '@/hooks/artwork/editor/useArtworkMeshWarp';
import { computeToolbarLayerBounds } from '@makeit-pod/core/artwork/queries/selectionBounds';
import { artworkTextWarps, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import type { SelectionRect } from '@/utils/artworkEditor.util';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { CANVAS_TOOLBAR_SLOT_ID } from '@/lib/artwork/canvasToolbarSlot';

// The slot is rendered by the editor view after the board cards, so look it up post-mount.
function useCanvasToolbarSlot(): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById(CANVAS_TOOLBAR_SLOT_ID));
  }, []);
  return slot;
}

type ArtworkMeshWarpToolbarProps = {
  board: ArtworkLayoutItem;
  meshWarp: ReturnType<typeof useArtworkMeshWarp>;
  editingTextLayerId: string | null;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  isMultiSelected: boolean;
  /**
   * Optimistic selection set during a drag. The toolbar is hidden when the user is dragging
   * a different layer kind, so the previous selection's toolbar does not linger while the new
   * selection's toolbar is mounting.
   */
  optimisticSelectedLayerId?: string | null;
};

/**
 * One floating transform toolbar shared by distort + wave + wrap (only one mesh layer can be selected).
 * Uses the same bounds computation as the selection frame (raw → visual → padded) so the toolbar
 * position matches the chrome box exactly, including ancestor transforms for nested layers.
 * Skipped while typing into the layer.
 */
export default function ArtworkMeshWarpToolbar({
  board,
  meshWarp,
  editingTextLayerId,
  toolbarRef,
  isMultiSelected,
  optimisticSelectedLayerId,
}: ArtworkMeshWarpToolbarProps) {
  const {
    distortTextLayer,
    waveTextLayer,
    wrapTextLayer,
    meshTextLayer,
    setDistortMode,
    setWaveMode,
    setWrapMode,
  } = meshWarp;

  const layer = meshTextLayer;
  const layerId = layer ? ('id' in layer ? String(layer.id) : '') : '';

  const isLocked = useArtworkEditorStore((s) => selectLayerLocked(s, layerId));
  const isHidden = useArtworkEditorStore((s) => selectLayerHidden(s, layerId));

  const isEditingDistortLayer =
    !!distortTextLayer && editingTextLayerId === getArtworkLayerKey(distortTextLayer);
  const isEditingWaveLayer =
    !!waveTextLayer && editingTextLayerId === getArtworkLayerKey(waveTextLayer);
  const isEditingWrapLayer =
    !!wrapTextLayer && editingTextLayerId === getArtworkLayerKey(wrapTextLayer);

  const isEditingThisLayer =
    layer === distortTextLayer
      ? isEditingDistortLayer
      : layer === waveTextLayer
        ? isEditingWaveLayer
        : layer === wrapTextLayer
          ? isEditingWrapLayer
          : false;

  const hasFrameForLayer = !isMultiSelected && !!layer && !isEditingThisLayer;
  const isWave = layer?.warp.type === 'wave';
  const isWrap = layer?.warp.type === 'wrap';

  // Get ancestors for computing world-space bounds (handles nested layers in groups)
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);
  const layerContext = useMemo(() => {
    if (!layer || !board) return null;
    const layout = layoutItems.find((item) => item.id === board.id);
    if (!layout?.layers) return null;
    const selectableLayers = layout.layers.filter(isSelectableArtworkLayer);
    return findNodeContext(selectableLayers, layer.id);
  }, [layer, board, layoutItems]);

  const ancestors = layerContext?.ancestors ?? [];
  const layoutOffset = { x: board.xCoordinate, y: board.yCoordinate };

  // Compute bounds using the same chain as selection frame:
  // raw → visual (mesh warp shift) → padded (text frame padding)
  // This handles ancestor transforms for nested layers correctly.
  const toolbarBounds =
    hasFrameForLayer && layer
      ? computeToolbarLayerBounds(
          artworkTextWarps,
          editorTextMeasurements,
          layer,
          ancestors,
          layoutOffset,
        )
      : null;

  // Anchor the toolbar above the visually top-most point of the rotated selection frame.
  const anchor = useFloatingToolbarAnchor(toolbarBounds);

  // Rotated AABB of the padded text frame (same geometry the anchor is derived
  // from, see computeFloatingToolbarAnchor) so the clamp knows what the toolbar
  // must not cover and can flip below the layer when the above slot overlaps.
  const selectionBounds = useMemo<SelectionRect | null>(
    () => (toolbarBounds ? computeRotatedAabbRect(toolbarBounds) : null),
    [toolbarBounds],
  );

  const curveSlot = useCanvasToolbarSlot();

  if (!layer) return null;
  if (isEditingThisLayer) return null;
  if (!toolbarBounds) return null;
  if (optimisticSelectedLayerId && optimisticSelectedLayerId !== layer.id) return null;
  if (isLocked) return null;
  if (isHidden) return null;
  if (layer.warp.type === 'distort') return null;

  if (isWave) {
    const payload = layer.warp.payload as ArtworkTextWaveWarpPayload;
    if (payload.mode !== 'transform' || !curveSlot) return null;
    // Docked above the canvas toolbar so it never covers the path being reshaped.
    return createPortal(
      <WaveCurvePopover layoutId={board.id} layer={layer} payload={payload} />,
      curveSlot,
    );
  }

  return (
    <FloatingToolbarShell
      anchor={anchor ?? { screenX: 0, screenY: 0 }}
      toolbarRef={toolbarRef}
      visible={anchor !== null}
      selectionBounds={selectionBounds}
      // Mirror the above gap: both are fixed screen px (unchanged by zoom).
      flipGapScreen={TOOLBAR_GAP}
    >
      <FloatingArtworkTextToolbar
        isTransformActive={
          (
            layer.warp.payload as
              | ArtworkTextDistortWarpPayload
              | ArtworkTextWaveWarpPayload
              | ArtworkTextWrapWarpPayload
          ).mode === 'transform'
        }
        onEnterTransform={() =>
          isWrap
            ? setWrapMode('transform')
            : isWave
              ? setWaveMode('transform')
              : setDistortMode('transform')
        }
      />
    </FloatingToolbarShell>
  );
}
