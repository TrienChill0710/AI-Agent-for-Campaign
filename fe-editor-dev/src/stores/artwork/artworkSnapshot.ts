/**
 * Artwork editor snapshot helpers — shared by `artworkEditorStore.ts` and
 * `pageSlice.ts`. Lives in its own module (not the store file) so the page
 * slice can import `snapFrom`/`SELECTION_RESET` without a circular import
 * back into the store.
 */

import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkSelectedLayer } from '@makeit-pod/core/artwork/model/layerKind';
import { layoutItemsToNodes } from '@makeit-pod/core/artwork/model/scenegraphMigrate';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import type { ArtworkEditorSnapshot } from '@makeit-pod/core/artwork/model/document';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import type { TabId } from '@/types/artwork.types';

/**
 * Fields reset whenever the active selection context changes from under the
 * user: page switch, hydrate, and an undo/redo that leaves none of the selected
 * layers (one that keeps some goes through {@link selectionAfterRestore}). Kept
 * as one constant (DRY) so every call site shares the same reset shape.
 */
/** Shared empty value of `marqueeHitLayerIds` (no marquee in progress). */
export const EMPTY_MARQUEE_HIT_LAYER_IDS: ReadonlySet<string> = new Set<string>();

export const SELECTION_RESET: {
  selectedLayers: [];
  primarySelectedLayerId: null;
  optimisticSelectedLayerId: null;
  hoveredLayerId: null;
  marqueeHitLayerIds: ReadonlySet<string>;
  multiSelectionBoxRotation: 0;
  textPanelDismissed: false;
  propertyPanelActiveTab: null;
  sharedLayerPickLayoutId: null;
} = {
  selectedLayers: [],
  primarySelectedLayerId: null,
  optimisticSelectedLayerId: null,
  hoveredLayerId: null,
  marqueeHitLayerIds: EMPTY_MARQUEE_HIT_LAYER_IDS,
  multiSelectionBoxRotation: 0,
  textPanelDismissed: false,
  propertyPanelActiveTab: null,
  sharedLayerPickLayoutId: null,
};

/** State shape {@link snapFrom} reads from — a subset of `ArtworkEditorState`. */
export interface SnapshotSourceState {
  layoutItems: ArtworkLayoutItem[];
  nodes?: Record<string, SceneNode>;
  rootIds?: string[];
  activeLayoutId: string;
  selectedLayoutIds: string[];
}

/**
 * Builds the undo/redo snapshot from live store state. Covers the ACTIVE
 * page's content only — pages are server entities outside undo history, and
 * every page keeps its own undo stack (see `pageUndoHistoryRegistry`).
 */
export function snapFrom(s: SnapshotSourceState): ArtworkEditorSnapshot {
  // Prefer stored nodes when available, otherwise derive from layoutItems for backward compat
  const hasNodes = s.nodes && Object.keys(s.nodes).length > 0 && s.rootIds && s.rootIds.length > 0;
  const derived = hasNodes
    ? { nodes: s.nodes, rootIds: s.rootIds }
    : layoutItemsToNodes(s.layoutItems);
  return {
    layoutItems: s.layoutItems,
    nodes: derived.nodes,
    rootIds: derived.rootIds,
    activeLayoutId: s.activeLayoutId,
    selectedLayoutIds: s.selectedLayoutIds,
  };
}

/** The layer selection {@link selectionAfterRestore} keeps, with the layouts holding it. */
export interface RestoredSelection {
  selectedLayers: ArtworkSelectedLayer[];
  primarySelectedLayerId: string;
  activeLayoutId: string;
  selectedLayoutIds: string[];
  /** Set only when another layer becomes primary: its panel opens fresh, as on a click. */
  textPanelDismissed?: false;
  propertyPanelActiveTab?: TabId;
}

/**
 * The layer selection to keep when undo/redo restores `layoutItems`: the selected layers that
 * still exist there, and the layout that now holds the primary one (an undo can move a layer
 * between layouts). Null when none survives (e.g. undoing the layer's creation); the caller
 * then falls back to the snapshot's layout selection.
 */
export function selectionAfterRestore(
  state: { selectedLayers: ArtworkSelectedLayer[]; primarySelectedLayerId: string | null },
  layoutItems: ArtworkLayoutItem[],
): RestoredSelection | null {
  const layoutOf = (layerId: string) =>
    layoutItems.find((layout) =>
      findNodeContext((layout.layers ?? []).filter(isSelectableArtworkLayer), layerId),
    )?.id;
  const kept = state.selectedLayers.flatMap((layer) => {
    const layoutId = layoutOf(layer.id);
    return layoutId ? [{ layer, layoutId }] : [];
  });
  if (kept.length === 0) return null;
  const primary =
    kept.find((entry) => entry.layer.id === state.primarySelectedLayerId) ?? kept[kept.length - 1];
  // The panel state (dismissed text panel, Personalize tab) belonged to the old primary; a
  // layer that takes over opens like a fresh selection does (see `selectLayer`).
  const primaryChanged = primary.layer.id !== state.primarySelectedLayerId;
  return {
    selectedLayers: kept.map((entry) => entry.layer),
    primarySelectedLayerId: primary.layer.id,
    activeLayoutId: primary.layoutId,
    selectedLayoutIds: [...new Set(kept.map((entry) => entry.layoutId))],
    ...(primaryChanged
      ? { textPanelDismissed: false as const, propertyPanelActiveTab: 'design' as TabId }
      : {}),
  };
}
