'use client';

import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import { isSelectableArtworkLayer, isShareableArtworkLayer } from '@/lib/artwork/layerSet';
import { selectPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { useArtworkEditorStore, type ArtworkEditorState } from '@/stores/artworkEditorStore';

const EMPTY_CANDIDATES: SelectableArtworkLayer[] = [];

export function selectSharedLayerPickLayoutId(s: ArtworkEditorState): string | null {
  const layoutId = s.sharedLayerPickLayoutId;
  if (!layoutId) return null;
  const layout = s.layoutItems.find((item) => item.id === layoutId);
  return layout && !layout.isCanvas ? layoutId : null;
}

export function selectIsCanvasSelectOnly(s: ArtworkEditorState): boolean {
  return selectPersonalizeMode(s) !== null || selectSharedLayerPickLayoutId(s) !== null;
}

/**
 * Whether the canvas is select-only, subscribed only while `isNeeded` (a layer showing
 * something that differs in that mode, e.g. its handles); `false` otherwise. Entering
 * Personalize or shared-layer pick then re-renders just those layers, not every one.
 */
export function useIsSelectOnlyWhen(isNeeded: boolean): boolean {
  return useArtworkEditorStore((s) => isNeeded && selectIsCanvasSelectOnly(s));
}

let memoizedLayers: ArtworkPersistedLayer[] | null = null;
let memoizedCandidates: SelectableArtworkLayer[] = EMPTY_CANDIDATES;

export function selectSharedLayerPickCandidates(s: ArtworkEditorState): SelectableArtworkLayer[] {
  const layoutId = selectSharedLayerPickLayoutId(s);
  if (!layoutId) return EMPTY_CANDIDATES;
  const layers = s.layoutItems.find((item) => item.id === layoutId)?.layers;
  if (!layers) return EMPTY_CANDIDATES;
  if (layers === memoizedLayers) return memoizedCandidates;
  memoizedLayers = layers;
  // Spec 3.4.1 §4.4: only layers NOT shared yet — an already-shared layer
  // must not be listed, ticked, counted in "selected" or picked on canvas.
  memoizedCandidates = layers.filter(
    (layer): layer is SelectableArtworkLayer =>
      isSelectableArtworkLayer(layer) && isShareableArtworkLayer(layer) && !isSharedLayer(layer),
  );
  return memoizedCandidates;
}

export function useSharedLayerPickLayoutId(): string | null {
  return useArtworkEditorStore(selectSharedLayerPickLayoutId);
}
