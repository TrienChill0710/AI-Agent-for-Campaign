'use client';

import { useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkSelectedLayer } from '@makeit-pod/core/artwork/model/layerKind';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { findNodeContext, flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { resolveSelectedLeafTargets } from '@/lib/artwork/selectedLeafTargets';

type ArtworkTextTarget = { layoutId: string; layer: ArtworkTextLayer };

/** Resolve the selected TEXT layers to their live objects. `selectedLayers`
 *  only carries light `{ id, mode }` refs (UUIDs, no layer shape), so each id
 *  is looked up in `layoutItems` through groups; selecting a group targets its
 *  flattened text children. Used lazily by the broadcast callback and by the
 *  narrow target selectors below. */
export function resolveArtworkTextTargets(
  selectedLayers: readonly ArtworkSelectedLayer[],
  layoutItems: readonly ArtworkLayoutItem[],
): ArtworkTextTarget[] {
  return resolveSelectedLeafTargets(selectedLayers, layoutItems).filter(
    (target): target is ArtworkTextTarget => isArtworkTextLayer(target.layer),
  );
}

/** Resolve the selected layer — recursing through groups and falling back to
 *  the first text child of a selected object — mirroring the pre-refactor
 *  `useSelectedArtworkLayerOfKind` behaviour for the section read path. */
function findSelectedTextLayer(
  layout: ArtworkLayoutItem | undefined,
  layerId: string,
): ArtworkTextLayer | null {
  if (!layout?.layers?.length) return null;
  const context = findNodeContext(layout.layers.filter(isSelectableArtworkLayer), layerId);
  if (!context) return null;
  if (isArtworkTextLayer(context.layer)) return context.layer;
  if (isArtworkObjectLayer(context.layer)) {
    return flattenLeaves(context.layer.layers).find(isArtworkTextLayer) ?? null;
  }
  return null;
}

/**
 * Narrow subscription for ONE text-panel section: the component re-renders only
 * when the PICKED fields of the selected text layer actually change — not on
 * every `layoutItems` write (warp knot drag-end, move, resize...), which is
 * what made every text panel section re-render as part of the same commit wave
 * (React Profiler: 12-updater commits per drag-end).
 *
 * `pick` returns nested object references + primitives (fill, stroke, shadow,
 * font...). A warp-payload edit replaces the layer object but keeps the nested
 * field references, so the shallow comparison bails — no re-render. Selection
 * changes flip `primarySelectedLayerId` and re-run the pick on the new layer.
 */
export function useSelectedArtworkTextSlice<T>(pick: (layer: ArtworkTextLayer) => T): T | null {
  const activeLayoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const primarySelectedLayerId = useArtworkEditorStore((s) => s.primarySelectedLayerId);
  return useArtworkEditorStore(
    useShallow((state) => {
      if (!activeLayoutId || !primarySelectedLayerId) return null;
      const layout = state.layoutItems.find((item) => item.id === activeLayoutId);
      const layer = findSelectedTextLayer(layout, primarySelectedLayerId);
      return layer ? pick(layer) : null;
    }),
  );
}

/** Full selected TEXT layer references, only when MULTI-selected (the rare
 *  panel case that needs whole layers for aggregates / effective-font math).
 *  Single-selection returns a stable `[]` so the section does not re-render on
 *  payload writes (the common case is served by `useSelectedArtworkTextSlice`). */
export function useArtworkMultiTextLayers(): ArtworkTextLayer[] {
  return useArtworkEditorStore(
    useShallow((state) => {
      const targets = resolveArtworkTextTargets(state.selectedLayers ?? [], state.layoutItems);
      return targets.length > 1 ? targets.map((target) => target.layer) : [];
    }),
  );
}

/** Narrow layer-action targets: the selected TEXT layer ids and their warp
 *  kinds — stable while the selection does not change, so a payload write
 *  (which rewrites the layer objects) does NOT re-render the section. The
 *  layout of a target is resolved lazily at call time. */
export function useArtworkTextActionTargets(): {
  ids: string[];
  warpTypesKey: string;
} {
  const ids = useArtworkEditorStore(
    useShallow((state) =>
      resolveArtworkTextTargets(state.selectedLayers ?? [], state.layoutItems)
        .map((target) => String(target.layer.id))
        .sort(),
    ),
  );
  const warpTypesKey = useArtworkEditorStore((state) => {
    if (ids.length === 0) return '';
    const targets = resolveArtworkTextTargets(state.selectedLayers ?? [], state.layoutItems);
    const warpByLayerId = new Map(
      targets.map((target) => [String(target.layer.id), target.layer.warp.type]),
    );
    return ids.map((id) => warpByLayerId.get(id) ?? 'none').join(',');
  });
  return { ids, warpTypesKey };
}

/** Broadcaster for a text update action without subscribing `layoutItems`:
 *  the action callbacks are stable, and the per-target layout is resolved
 *  lazily from the store at call time. */
export function useArtworkTextBroadcastAction(): <P>(
  action: (layoutId: string, layerId: string, patch: P) => void,
  patch: P,
) => void {
  return useCallback((action, patch) => {
    const store = useArtworkEditorStore.getState();
    for (const { layoutId, layer } of resolveArtworkTextTargets(
      store.selectedLayers ?? [],
      store.layoutItems,
    )) {
      action(layoutId, String(layer.id), patch);
    }
  }, []);
}
