'use client';

import { useCallback, useMemo } from 'react';

import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useDistortTransformMode } from '@/hooks/artwork/editor/warpText/useDistortTransformMode';
import { useWaveTransformMode } from '@/hooks/artwork/editor/warpText/useWaveTransformMode';
import { useWrapTransformMode } from '@/hooks/artwork/editor/warpText/useWrapTransformMode';
type UseArtworkMeshWarpArgs = {
  /** Single board — kept for backward compat. When `allLayouts` is provided, it takes priority. */
  board: ArtworkLayoutItem;
  /** All layouts — when provided, the hook searches across all layouts for the selected layer. */
  allLayouts?: readonly ArtworkLayoutItem[];
  primarySelectedLayerId: string | null;
};

/**
 * Owns the selected mesh-warp layer (distort, wave, or wrap — only one can be active) and the
 * shared transform mode wiring for all three.
 */
export function useArtworkMeshWarp({
  board,
  allLayouts,
  primarySelectedLayerId,
}: UseArtworkMeshWarpArgs) {
  const searchLayouts = useMemo(() => allLayouts ?? [board], [allLayouts, board]);
  const isSoleSelection = useArtworkEditorStore((s) => s.selectedLayers.length <= 1);
  const soleSelectedLayerId = isSoleSelection ? primarySelectedLayerId : null;

  const findLayer = useCallback(
    (id: string | null): { layer: ArtworkTextLayer; layout: ArtworkLayoutItem } | null => {
      if (!id) return null;
      for (const layout of searchLayouts) {
        // Resolve recursively so a text layer nested inside an OBJECT group
        // is found. The previous flat layout.layers.find missed nested text
        // layers and hid the mesh-warp toolbar when the text was in a group.
        const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
        const ctx = findNodeContext(selectable, id);
        if (ctx && isArtworkTextLayer(ctx.layer)) {
          return { layer: ctx.layer, layout };
        }
      }
      return null;
    },
    [searchLayouts],
  );

  const distortTextLayer = useMemo(() => {
    const found = findLayer(soleSelectedLayerId);
    return found && found.layer.warp.type === 'distort' ? found.layer : null;
  }, [findLayer, soleSelectedLayerId]);

  const waveTextLayer = useMemo(() => {
    const found = findLayer(soleSelectedLayerId);
    return found && found.layer.warp.type === 'wave' ? found.layer : null;
  }, [findLayer, soleSelectedLayerId]);

  const wrapTextLayer = useMemo(() => {
    const found = findLayer(soleSelectedLayerId);
    return found && found.layer.warp.type === 'wrap' ? found.layer : null;
  }, [findLayer, soleSelectedLayerId]);

  // The selected mesh-warp layer (distort, wave, or wrap) — only one can be active.
  const meshTextLayer = useMemo(
    () => distortTextLayer ?? waveTextLayer ?? wrapTextLayer,
    [distortTextLayer, waveTextLayer, wrapTextLayer],
  );

  // Resolve the layout id + layers for the transform mode hooks.
  const activeFound = useMemo(
    () => findLayer(soleSelectedLayerId),
    [findLayer, soleSelectedLayerId],
  );
  const activeLayoutId = activeFound?.layout.id ?? board.id;
  const activeLayoutLayers = activeFound?.layout.layers ?? board.layers;

  const { setDistortMode, exitTransformBeforeEdit } = useDistortTransformMode({
    layoutId: activeLayoutId,
    layoutLayers: activeLayoutLayers,
    distortTextLayer,
  });

  const { setWaveMode, exitTransformBeforeEdit: exitWaveTransformBeforeEdit } =
    useWaveTransformMode({
      layoutId: activeLayoutId,
      layoutLayers: activeLayoutLayers,
      waveTextLayer,
    });

  const { setWrapMode, exitTransformBeforeEdit: exitWrapTransformBeforeEdit } =
    useWrapTransformMode({
      layoutId: activeLayoutId,
      layoutLayers: activeLayoutLayers,
      wrapTextLayer,
    });

  return useMemo(
    () => ({
      distortTextLayer,
      waveTextLayer,
      wrapTextLayer,
      meshTextLayer,
      setDistortMode,
      setWaveMode,
      setWrapMode,
      exitTransformBeforeEdit,
      exitWaveTransformBeforeEdit,
      exitWrapTransformBeforeEdit,
    }),
    [
      distortTextLayer,
      waveTextLayer,
      wrapTextLayer,
      meshTextLayer,
      setDistortMode,
      setWaveMode,
      setWrapMode,
      exitTransformBeforeEdit,
      exitWaveTransformBeforeEdit,
      exitWrapTransformBeforeEdit,
    ],
  );
}
