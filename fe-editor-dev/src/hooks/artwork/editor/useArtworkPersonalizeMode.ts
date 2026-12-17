'use client';

import { useShallow } from 'zustand/react/shallow';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import {
  resolvePersonalizeMediaKind,
  type PersonalizeMediaKind,
} from '@makeit-pod/core/personalization/personalizeLayer';
import { useArtworkEditorStore, type ArtworkEditorState } from '@/stores/artworkEditorStore';
import { isNodeInteractive } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import { isEditorPersonalizeSwitchableLayer } from '@/lib/personalization/designElements';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

export type ArtworkPersonalizeMode = {
  layoutId: string;
  layerId: string;
  /** Kind of the layer; its layer UI's `personalize` slot draws the buyer preview. */
  layerKind: keyof ArtworkLayerKindMap;
  /** Dynamic or placeholder, for an image or vector; `null` for other kinds. */
  mediaKind: PersonalizeMediaKind | null;
};

type PersonalizeModeInputs = Pick<
  ArtworkEditorState,
  | 'propertyPanelActiveTab'
  | 'activeLayoutId'
  | 'primarySelectedLayerId'
  | 'selectedLayers'
  | 'layoutItems'
>;

let memoizedInputs: PersonalizeModeInputs | null = null;
let memoizedMode: ArtworkPersonalizeMode | null = null;

function computePersonalizeMode(s: PersonalizeModeInputs): ArtworkPersonalizeMode | null {
  if (s.propertyPanelActiveTab !== 'personalize') return null;
  if (!s.activeLayoutId || !s.primarySelectedLayerId || s.selectedLayers.length !== 1) return null;
  const layout = s.layoutItems.find((item) => item.id === s.activeLayoutId);
  if (!layout || layout.isCanvas) return null;
  const layer = findLayerInLayout(
    artworkLayerSet,
    s.layoutItems,
    s.activeLayoutId,
    s.primarySelectedLayerId,
  );
  if (!layer || !isNodeInteractive(layer) || !isEditorPersonalizeSwitchableLayer(layer)) {
    return null;
  }
  return {
    layoutId: s.activeLayoutId,
    layerId: s.primarySelectedLayerId,
    // A content layer: never the layout pseudo-kind.
    layerKind: artworkLayerSet.kindOf(layer) as keyof ArtworkLayerKindMap,
    mediaKind: resolvePersonalizeMediaKind(layer),
  };
}

export function selectPersonalizeMode(s: ArtworkEditorState): ArtworkPersonalizeMode | null {
  const inputs = memoizedInputs;
  if (
    inputs &&
    inputs.propertyPanelActiveTab === s.propertyPanelActiveTab &&
    inputs.activeLayoutId === s.activeLayoutId &&
    inputs.primarySelectedLayerId === s.primarySelectedLayerId &&
    inputs.selectedLayers === s.selectedLayers &&
    inputs.layoutItems === s.layoutItems
  ) {
    return memoizedMode;
  }
  memoizedInputs = {
    propertyPanelActiveTab: s.propertyPanelActiveTab,
    activeLayoutId: s.activeLayoutId,
    primarySelectedLayerId: s.primarySelectedLayerId,
    selectedLayers: s.selectedLayers,
    layoutItems: s.layoutItems,
  };
  memoizedMode = computePersonalizeMode(s);
  return memoizedMode;
}

export function useArtworkPersonalizeMode(): ArtworkPersonalizeMode | null {
  return useArtworkEditorStore(useShallow(selectPersonalizeMode));
}

export function exitPersonalizeMode(): void {
  useArtworkEditorStore.getState().setPropertyPanelActiveTab('design');
}

/** Which layers Personalize mode keeps at full opacity; every other layer is dimmed. */
type PersonalizeDimScope = {
  /** The layer being personalized. */
  layerId: string;
  /** The board holding the groups the layer sits in, when it is a group child. */
  ancestorLayoutId: string | null;
  /** Those groups: dimming one would dim the layer inside it too. */
  ancestorIds: ReadonlySet<string>;
};

const NO_ANCESTORS: ReadonlySet<string> = new Set();
let memoizedDimInputs: {
  mode: ArtworkPersonalizeMode | null;
  selectedLayers: ArtworkEditorState['selectedLayers'];
  primarySelectedLayerId: string | null;
  layoutItems: ArtworkEditorState['layoutItems'];
} | null = null;
let memoizedDimScope: PersonalizeDimScope | null = null;

function computeDimScope(s: ArtworkEditorState): PersonalizeDimScope | null {
  const selected = s.selectedLayers[0];
  if (!selected || !s.primarySelectedLayerId) return null;
  const scope = { layerId: String(selected.id), ancestorLayoutId: null, ancestorIds: NO_ANCESTORS };
  for (const layout of s.layoutItems) {
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    const context = findNodeContext(selectable, s.primarySelectedLayerId);
    if (!context) continue;
    if (context.ancestors.length === 0) return scope;
    return {
      ...scope,
      ancestorLayoutId: layout.id,
      ancestorIds: new Set(context.ancestors.map((ancestor) => String(ancestor.id))),
    };
  }
  return scope;
}

function selectPersonalizeDimScope(s: ArtworkEditorState): PersonalizeDimScope | null {
  const mode = selectPersonalizeMode(s);
  const inputs = memoizedDimInputs;
  if (
    inputs &&
    inputs.mode === mode &&
    inputs.selectedLayers === s.selectedLayers &&
    inputs.primarySelectedLayerId === s.primarySelectedLayerId &&
    inputs.layoutItems === s.layoutItems
  ) {
    return memoizedDimScope;
  }
  memoizedDimInputs = {
    mode,
    selectedLayers: s.selectedLayers,
    primarySelectedLayerId: s.primarySelectedLayerId,
    layoutItems: s.layoutItems,
  };
  memoizedDimScope = mode ? computeDimScope(s) : null;
  return memoizedDimScope;
}

/**
 * Whether Personalize mode dims this layer: every layer but the one being personalized
 * and the groups it sits in. Cheap enough to run per layer on every store change.
 */
export function selectIsLayerDimmed(
  s: ArtworkEditorState,
  layoutId: string,
  layerId: string,
): boolean {
  const scope = selectPersonalizeDimScope(s);
  if (!scope || layerId === scope.layerId) return false;
  return !(layoutId === scope.ancestorLayoutId && scope.ancestorIds.has(layerId));
}
