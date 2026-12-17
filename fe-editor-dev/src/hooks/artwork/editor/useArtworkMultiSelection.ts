'use client';

import { useMemo } from 'react';
import { flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { getArtworkLayerKind, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

export type ArtworkMultiSelection = {
  selectedLayoutId: string | null;
  layers: SelectableArtworkLayer[];
  ids: string[];
  commonKind: ArtworkLayerKind | null;
  isMulti: boolean;
  layoutOf: Map<string, string>;
  byLayout: Map<string, SelectableArtworkLayer[]>;
};

type ArtworkMultiSelectionOptions = {
  includeObjectChildren?: boolean;
  recursiveObjectChildren?: boolean;
};

const EMPTY: ArtworkMultiSelection = {
  selectedLayoutId: null,
  layers: [],
  ids: [],
  commonKind: null,
  isMulti: false,
  layoutOf: new Map(),
  byLayout: new Map(),
};

export function useArtworkMultiSelection(
  options: ArtworkMultiSelectionOptions = {},
): ArtworkMultiSelection {
  const { includeObjectChildren = false, recursiveObjectChildren = false } = options;
  const activeLayoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const selectedLayers = useArtworkEditorStore((s) => s.selectedLayers);

  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);

  const selectedLayerIds = useMemo(() => selectedLayers.map((s) => s.id), [selectedLayers]);

  const snapshotById = useMemo(() => {
    const map = new Map<string, { layer: SelectableArtworkLayer; layoutId: string }>();
    if (selectedLayerIds.length === 0) return map;
    const ids = new Set(selectedLayerIds.map(String));
    let remaining = selectedLayerIds.length;
    for (const layout of layoutItems) {
      for (const layer of layout.layers ?? []) {
        if (!isSelectableArtworkLayer(layer)) continue;
        if (ids.has(String(layer.id))) {
          map.set(String(layer.id), { layer, layoutId: layout.id });
          remaining--;
        }
        if (isArtworkObjectLayer(layer)) {
          for (const child of layer.layers) {
            if (isSelectableArtworkLayer(child) && ids.has(String(child.id))) {
              map.set(String(child.id), { layer: child, layoutId: layout.id });
              remaining--;
            }
          }
        }
        if (remaining === 0) return map;
      }
    }
    return map;
  }, [layoutItems, selectedLayerIds]);

  return useMemo(() => {
    if (selectedLayerIds.length === 0) {
      return { ...EMPTY, selectedLayoutId: activeLayoutId || null };
    }

    const layers: SelectableArtworkLayer[] = [];
    const layoutOf = new Map<string, string>();
    const byLayout = new Map<string, SelectableArtworkLayer[]>();
    for (const id of selectedLayerIds) {
      const entry = snapshotById.get(id);
      if (!entry) continue;
      const resolvedLayers =
        includeObjectChildren && isArtworkObjectLayer(entry.layer)
          ? recursiveObjectChildren
            ? flattenLeaves(entry.layer.layers)
            : entry.layer.layers
          : [entry.layer];
      if (resolvedLayers.length === 0) {
        layoutOf.set(id, entry.layoutId);
        continue;
      }
      const group = byLayout.get(entry.layoutId) ?? [];
      if (group.length === 0) byLayout.set(entry.layoutId, group);
      for (const layer of resolvedLayers) {
        layers.push(layer);
        layoutOf.set(layer.id, entry.layoutId);
        group.push(layer);
      }
    }

    if (layers.length === 0) {
      return { ...EMPTY, selectedLayoutId: activeLayoutId || null };
    }

    const firstKind = getArtworkLayerKind(layers[0]);
    const commonKind = layers.every((layer) => getArtworkLayerKind(layer) === firstKind)
      ? firstKind
      : null;

    return {
      selectedLayoutId: activeLayoutId || null,
      layers,
      ids: layers.map((layer) => layer.id),
      commonKind,
      isMulti: layers.length > 1,
      layoutOf,
      byLayout,
    };
  }, [
    activeLayoutId,
    snapshotById,
    selectedLayerIds,
    includeObjectChildren,
    recursiveObjectChildren,
  ]);
}
