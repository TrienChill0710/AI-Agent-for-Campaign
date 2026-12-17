import type { StoreApi } from 'zustand';
import {
  moveLayerIntoGroup,
  moveLayerToRootLevel,
  reorderLayers,
  reorderLayersToIndex,
} from '@makeit-pod/core/artwork/commands/layerOrder';
import type { TabId } from '@/types/artwork.types';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type {
  ArtworkLayerKind,
  ArtworkSelectedLayer,
} from '@makeit-pod/core/artwork/model/layerKind';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { findNode, findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { generateLayerId } from '@makeit-pod/core/artwork/model/layerId';
import { buildPlacedObjectLayer } from '@makeit-pod/core/artwork/commands/placeObject';
import { cloneLayerAsNewEntity } from '@makeit-pod/core/artwork/commands/cloneLayers';
import { isEditorPersonalizeSwitchableLayer } from '@/lib/personalization/designElements';
import { getMaskClipBBox } from '@/lib/artwork/maskClipPath';
import { resolveLayerStackOffset } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import {
  bakeGroupRotationIntoChild,
  toObjectFrameSize,
} from '@makeit-pod/core/artwork/commands/artworkObjectSource';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { syncSharedLayerFields } from '@makeit-pod/core/artwork/commands/sharedLayers';
import { clearSystemClipboard } from '@/utils/artworkEditor.util';
import {
  type AnyLayer,
  applyLayerBoundsPatch,
  type LayerBoundsPatch,
  type LayerTransformPatch,
  cloneSelectableLayerWithNewIds,
  mapSelectableLayers,
  removeLayerFromParentById,
  removeSelectableLayerDeep,
  resolveSelectedLayerMode,
} from '@makeit-pod/core/artwork/commands/layerTree';

function withoutServerIdentity<T extends object>(layer: T): T {
  const clone = cloneLayerAsNewEntity(layer);
  const children = (clone as { layers?: unknown }).layers;
  if (Array.isArray(children)) {
    (clone as { layers: unknown[] }).layers = children.map((child) =>
      typeof child === 'object' && child !== null ? withoutServerIdentity(child) : child,
    );
  }
  return clone;
}

/** How the canvas chrome frames a multi-layer selection. */

export type CommonLayerHostState = {
  layoutItems: Array<{
    id: string;
    width: number;
    height: number;
    xCoordinate?: number;
    yCoordinate?: number;
    isCanvas?: boolean;
    layers?: AnyLayer[];
  }>;
  nodes: Record<string, SceneNode>;
  rootIds: string[];
  activeLayoutId: string;
  selectedLayoutIds: string[];
  camera: { zoom: number };
  textPanelDismissed: boolean;
  optimisticSelectedLayerId: string | null;
  propertyPanelActiveTab: TabId | null;
};

export type PerKindLayerHostState = CommonLayerHostState & {
  selectedLayers: ArtworkSelectedLayer[];
  primarySelectedLayerId: string | null;
};

export function getArtworkLayerKey(layer: { id: string }): string {
  return layer.id;
}

export function selectAfterMutation<S extends CommonLayerHostState>(
  _state: S,
  layoutId: string,
  layerId: string,
  mode: ArtworkLayerKind,
): Partial<S> {
  return {
    activeLayoutId: layoutId,
    selectedLayoutIds: [layoutId],
    selectedLayers: [{ id: layerId, mode }],
    primarySelectedLayerId: layerId,
    optimisticSelectedLayerId: layerId,
    propertyPanelActiveTab: 'design',
    textPanelDismissed: false,
  } as unknown as Partial<S>;
}

type CreatedLayer = { layoutId: string; layer: SelectableArtworkLayer };

function selectCreatedLayers<S extends CommonLayerHostState>(
  state: S,
  created: readonly CreatedLayer[],
): Partial<S> {
  const last = created[created.length - 1];
  const base = selectAfterMutation(
    state,
    last.layoutId,
    last.layer.id,
    resolveSelectedLayerMode(artworkLayerSet, last.layer),
  );
  if (created.length === 1) return base;
  return {
    ...base,
    selectedLayoutIds: [...new Set(created.map((entry) => entry.layoutId))],
    selectedLayers: created.map((entry) => ({
      id: entry.layer.id,
      mode: resolveSelectedLayerMode(artworkLayerSet, entry.layer),
    })),
    optimisticSelectedLayerId: null,
    multiSelectionBoxRotation: 0,
  } as unknown as Partial<S>;
}

function resolveBatchTargets(
  state: CommonLayerHostState & { selectedLayers: readonly ArtworkSelectedLayer[] },
  layoutId: string,
  layerId: string,
): Array<{ layoutId: string; layerId: string }> {
  const selectedIds = new Set(state.selectedLayers.map((layer) => String(layer.id)));
  if (selectedIds.size < 2 || !selectedIds.has(String(layerId))) return [{ layoutId, layerId }];
  const targets: Array<{ layoutId: string; layerId: string }> = [];
  const walk = (ownerLayoutId: string, layers: readonly unknown[]) => {
    for (const layer of layers) {
      if (!isSelectableArtworkLayer(layer)) continue;
      if (selectedIds.has(String(layer.id))) {
        targets.push({ layoutId: ownerLayoutId, layerId: String(layer.id) });
      } else if (isArtworkObjectLayer(layer)) {
        walk(ownerLayoutId, layer.layers);
      }
    }
  };
  for (const item of state.layoutItems) walk(item.id, item.layers ?? []);
  return targets;
}

export function patchLayer<S extends CommonLayerHostState>(
  state: S,
  layoutId: string,
  layerId: string,
  // per-kind updater — mỗi slice truyền updater đã typed riêng cho loại layer của nó
  updater: (layer: any) => any,
): Partial<Pick<S, 'layoutItems'>> {
  return {
    layoutItems: state.layoutItems.map((layout) =>
      layout.id !== layoutId
        ? layout
        : {
            ...layout,
            layers: mapSelectableLayers(artworkLayerSet, layout.layers ?? [], layerId, updater),
          },
    ),
  };
}

export interface ArtworkCommonLayerSlice {
  selectedLayers: ArtworkSelectedLayer[];
  primarySelectedLayerId: string | null;
  optimisticSelectedLayerId: string | null;
  multiSelectionBoxRotation: number;
  layerClipboard: SelectableArtworkLayer[] | null;
  setMultiSelectionBoxRotation: (rotation: number) => void;
  selectLayer: (layoutId: string, layerId: string, mode: ArtworkLayerKind) => void;
  appendLayerSelection: (layoutId: string, layerId: string, mode: ArtworkLayerKind) => void;
  setLayerSelection: (layers: ArtworkSelectedLayer[], layoutIds: string[]) => void;
  addLayer: (layoutId: string, layer: SelectableArtworkLayer) => string | null;
  /**
   * Applies a pure command (layer in, layer out) to one layer of a board, nested ones
   * included. A command that returns the layer unchanged writes nothing.
   */
  updateLayer: <Layer extends SelectableArtworkLayer>(
    layoutId: string,
    layerId: string,
    command: (layer: Layer) => Layer,
  ) => void;
  createDefaultImageLayer: (
    x: number,
    y: number,
    zCoordinate: number,
    src?: string,
    config?: Record<string, unknown>,
    width?: number,
    height?: number,
  ) => ArtworkImageLayer;
  removeLayer: (layoutId: string, layerId: string) => void;
  placeObjectLayers: (
    layoutId: string,
    layers: SelectableArtworkLayer[],
    x: number,
    y: number,
    width?: number,
    height?: number,
    rotation?: number,
    sourceObjectId?: number,
  ) => string[];
  convertLayersToObject: (
    layoutId: string,
    layerIds: string[],
    layers: SelectableArtworkLayer[],
    x: number,
    y: number,
    width: number,
    height: number,
    name?: string,
    objectRole?: ArtworkObjectLayer['objectRole'],
    rotation?: number,
  ) => string | null;
  ungroupObjectLayer: (layoutId: string, layerId: string) => string[];
  /**
   * US-12H R-L19: phân rã mask group thành các single layer độc lập đồng cấp
   * (gồm cả mask layer gốc). Chỉ hoạt động khi objectRole === 'mask'.
   */
  releaseMask: (layoutId: string, maskGroupId: string) => string[];
  reorderLayer: (
    layoutId: string,
    layerId: string,
    mode: 'front' | 'forward' | 'backward' | 'back',
  ) => void;
  reorderLayerToIndex: (layoutId: string, layerId: string, targetIndex: number) => void;
  moveLayerToGroup: (
    layoutId: string,
    layerId: string,
    targetGroupId: string,
    targetIndex: number,
  ) => void;
  moveLayerToRoot: (layoutId: string, layerId: string, targetIndex: number) => void;
  moveLayerAcrossLayouts: (
    sourceLayoutId: string,
    targetLayoutId: string,
    layerId: string,
    targetIndex: number,
  ) => void;
  copyLayer: (layoutId: string, layerId: string) => void;
  pasteLayer: (targetLayoutId?: string) => string | null;
  duplicateLayer: (layoutId: string, layerId: string) => string | null;
  moveLayer: (layoutId: string, layerId: string, x: number, y: number) => void;
  moveLayers: (layoutId: string, moves: { id: string; x: number; y: number }[]) => void;
  moveLayerToLayout: (
    layerId: string,
    sourceLayoutId: string,
    targetLayoutId: string,
    x: number,
    y: number,
  ) => void;
  updateLayerBounds: (layoutId: string, layerId: string, patch: LayerBoundsPatch) => void;
  updateLeafLayersBounds: (
    targets: ReadonlyArray<{ layoutId: string; layerId: string }>,
    patch: LayerBoundsPatch,
  ) => void;
  updateLayerTransform: (layoutId: string, layerId: string, patch: LayerTransformPatch) => void;
}

/**
 * Applies a core layer command to one board's layers. Leaves state untouched (`{}`) when
 * the board has no layers or the command returns `null` (move not allowed / not found).
 */
function updateBoardLayers<S extends CommonLayerHostState>(
  state: S,
  layoutId: string,
  command: (layers: AnyLayer[]) => AnyLayer[] | null,
): Partial<S> {
  const item = state.layoutItems.find((i) => String(i.id) === String(layoutId));
  if (!item?.layers) return {} as Partial<S>;
  const layers = command(item.layers);
  if (!layers) return {} as Partial<S>;
  return {
    layoutItems: state.layoutItems.map((i) => (i.id === layoutId ? { ...i, layers } : i)),
  } as Partial<S>;
}

function patchLeafLayers<TLayer extends AnyLayer>(
  layers: TLayer[],
  layerIds: ReadonlySet<string>,
  patch: LayerBoundsPatch,
): TLayer[] {
  let changed = false;
  const next = layers.map((layer) => {
    if (isArtworkObjectLayer(layer)) {
      const nested = patchLeafLayers(layer.layers, layerIds, patch);
      if (nested === layer.layers) return layer;
      changed = true;
      return { ...layer, layers: nested } as TLayer;
    }
    if (!isSelectableArtworkLayer(layer) || !layerIds.has(String(layer.id))) return layer;
    changed = true;
    return applyLayerBoundsPatch(layer, patch) as TLayer;
  });
  return changed ? next : layers;
}

export function createArtworkCommonLayerSlice<
  TState extends CommonLayerHostState & ArtworkCommonLayerSlice,
>(set: StoreApi<TState>['setState'], get: StoreApi<TState>['getState']): ArtworkCommonLayerSlice {
  /**
   * US-12H: kéo layer từ NGOÀI vào mask group → nếu layer nằm ngoài vùng shape
   * (hình thường "đẩy vào giữa" box do padding viewBox), nó bị clip hết → nhìn
   * như "biến mất". Tự đưa tâm layer vào tâm vùng shape.
   */
  const pullLayerIntoMaskShape = (
    layer: SelectableArtworkLayer,
    target: ArtworkObjectLayer,
  ): SelectableArtworkLayer => {
    const bbox = getMaskClipBBox(target);
    if (!bbox) return layer;
    const w = (layer as { width?: number }).width ?? 0;
    const h = (layer as { height?: number }).height ?? 0;
    const centerX = layer.xCoordinate + w / 2;
    const centerY = layer.yCoordinate + h / 2;
    if (
      centerX >= bbox.x &&
      centerX <= bbox.x + bbox.width &&
      centerY >= bbox.y &&
      centerY <= bbox.y + bbox.height
    ) {
      return layer;
    }
    return {
      ...layer,
      xCoordinate: bbox.x + bbox.width / 2 - w / 2,
      yCoordinate: bbox.y + bbox.height / 2 - h / 2,
    };
  };
  return {
    selectedLayers: [],
    primarySelectedLayerId: null,
    optimisticSelectedLayerId: null,
    multiSelectionBoxRotation: 0,
    layerClipboard: null,

    setMultiSelectionBoxRotation: (rotation) =>
      set({ multiSelectionBoxRotation: rotation } as Partial<TState>),

    selectLayer: (layoutId, layerId, mode) => {
      const state = get();
      const normalizedId = String(layerId);
      const isSameSelection =
        state.activeLayoutId === layoutId && state.primarySelectedLayerId === normalizedId;
      const target = state.layoutItems.find((item) => item.id === layoutId);
      const targetLayer = target
        ? findNodeContext((target.layers ?? []).filter(isSelectableArtworkLayer), normalizedId)
            ?.layer
        : null;
      const keepsPersonalizeTab =
        state.propertyPanelActiveTab === 'personalize' &&
        targetLayer != null &&
        isEditorPersonalizeSwitchableLayer(targetLayer);
      const patch = {
        activeLayoutId: layoutId,
        selectedLayoutIds: [layoutId],
        selectedLayers: [{ id: normalizedId, mode }],
        primarySelectedLayerId: normalizedId,
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: isSameSelection ? state.textPanelDismissed : false,
        propertyPanelActiveTab:
          isSameSelection || keepsPersonalizeTab
            ? state.propertyPanelActiveTab
            : ('design' as TabId),
      };
      set(patch as Partial<TState>);
    },

    setLayerSelection: (layers, layoutIds) =>
      set({
        selectedLayers: layers,
        primarySelectedLayerId: layers.at(-1)?.id ?? null,
        selectedLayoutIds: layoutIds,
        activeLayoutId: layoutIds.at(-1) ?? '',
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: false,
        propertyPanelActiveTab: 'design',
      } as Partial<TState>),

    appendLayerSelection: (layoutId, layerId, mode) =>
      set((state) => {
        const current = (state as unknown as ArtworkCommonLayerSlice).selectedLayers;
        const normalizedId = String(layerId);
        const isAlreadySelected = current.some((layer) => String(layer.id) === normalizedId);
        const nextLayers = isAlreadySelected
          ? current.filter((layer) => String(layer.id) !== normalizedId)
          : [...current, { id: normalizedId, mode }];
        const nextSelectedLayoutIds = new Set<string>();
        const layerIds = [...new Set(nextLayers.map((layer) => layer.id))];
        for (const item of state.layoutItems) {
          const selectableLayers = (item.layers ?? []).filter(isSelectableArtworkLayer);
          const hasSelectedLayer = layerIds.some(
            (id) => findNodeContext(selectableLayers, id) !== null,
          );
          if (hasSelectedLayer) nextSelectedLayoutIds.add(item.id);
        }
        return {
          activeLayoutId: layoutId,
          selectedLayoutIds: [...nextSelectedLayoutIds],
          selectedLayers: nextLayers,
          primarySelectedLayerId: nextLayers.at(-1)?.id ?? null,
          optimisticSelectedLayerId: null,
          multiSelectionBoxRotation: 0,
          textPanelDismissed: false,
          propertyPanelActiveTab: 'design',
        } as Partial<TState>;
      }),

    addLayer: (layoutId, layer) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target) return null;

      const newLayer: SelectableArtworkLayer = {
        ...layer,
        zCoordinate: (target.layers ?? []).length + 1,
      };

      set({
        ...selectAfterMutation(
          get() as unknown as CommonLayerHostState,
          layoutId,
          newLayer.id,
          resolveSelectedLayerMode(artworkLayerSet, newLayer),
        ),
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: [...(item.layers ?? []), newLayer] } : item,
        ),
      } as Partial<TState>);

      return newLayer.id;
    },

    updateLayer: (layoutId, layerId, command) => {
      const target = get().layoutItems.find((item) => item.id === layoutId);
      const context = target
        ? findNodeContext((target.layers ?? []).filter(isSelectableArtworkLayer), layerId)
        : null;
      if (!context) return;
      const next = command(context.layer as Parameters<typeof command>[0]);
      if (next === context.layer) return;
      set((state) => {
        const patched = patchLayer(
          state as unknown as CommonLayerHostState,
          layoutId,
          layerId,
          () => next,
        ) as Partial<TState>;
        // Copies the kind's `shareable.fields` (e.g. its own data, opacity) onto shared twins.
        const items = (patched as { layoutItems?: typeof state.layoutItems }).layoutItems;
        if (!items) return patched;
        const synced = syncSharedLayerFields(artworkLayerSet, items, layoutId, layerId);
        return synced === items
          ? patched
          : ({ ...patched, layoutItems: synced } as Partial<TState>);
      });
    },

    createDefaultImageLayer: (x, y, zCoordinate, src, config, width, height) => {
      const layer = createDefaultArtworkImageLayer({ x, y, zCoordinate, src });
      return {
        ...layer,
        width: width ?? layer.width,
        height: height ?? layer.height,
        config,
      };
    },

    removeLayer: (layoutId, layerId) =>
      set((state) => {
        // R-L22: delete mask layer gốc (gray pill) → xóa TOÀN BỘ mask group
        // (gồm mask layer gốc + tất cả layer con bên trong)
        let targetId = layerId;
        const item = state.layoutItems.find((i) => i.id === layoutId);
        const selectableLayers = (item?.layers ?? []).filter(
          isSelectableArtworkLayer,
        ) as SelectableArtworkLayer[];
        const layerContext = findNodeContext(selectableLayers, layerId);
        if (layerContext && layerContext.ancestors.length > 0) {
          const parent = layerContext.ancestors[layerContext.ancestors.length - 1];
          if (
            isLayerMaskGroup(parent) &&
            parent.layers.length > 0 &&
            String(parent.layers[parent.layers.length - 1].id) === String(layerId)
          ) {
            targetId = parent.id;
          }
        }

        return {
          layoutItems: state.layoutItems.map((item) =>
            item.id === layoutId
              ? {
                  ...item,
                  layers: removeSelectableLayerDeep(artworkLayerSet, item.layers, targetId),
                }
              : item,
          ),
          selectedLayers: (state as unknown as ArtworkCommonLayerSlice).selectedLayers.filter(
            (layer) => layer.id !== targetId,
          ),
          primarySelectedLayerId:
            (state as unknown as ArtworkCommonLayerSlice).primarySelectedLayerId === targetId
              ? null
              : (state as unknown as ArtworkCommonLayerSlice).primarySelectedLayerId,
          optimisticSelectedLayerId:
            (state as unknown as ArtworkCommonLayerSlice).optimisticSelectedLayerId === targetId
              ? null
              : (state as unknown as ArtworkCommonLayerSlice).optimisticSelectedLayerId,
          propertyPanelActiveTab:
            (state as unknown as ArtworkCommonLayerSlice).primarySelectedLayerId === targetId
              ? null
              : state.propertyPanelActiveTab,
        } as Partial<TState>;
      }),

    placeObjectLayers: (
      layoutId,
      layers,
      x,
      y,
      payloadWidth,
      payloadHeight,
      rotation = 0,
      sourceObjectId,
    ) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target || layers.length === 0) return [];

      const objectLayer = buildPlacedObjectLayer(artworkLayerSet, {
        layers,
        x,
        y,
        width: payloadWidth,
        height: payloadHeight,
        rotation,
        zCoordinate: (target.layers ?? []).length + 1,
        sourceObjectId,
      });

      set({
        ...selectAfterMutation(
          get() as unknown as CommonLayerHostState,
          layoutId,
          objectLayer.id,
          'object',
        ),
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: [...(item.layers ?? []), objectLayer] } : item,
        ),
        multiSelectionBoxRotation: 0,
      } as Partial<TState>);

      return [objectLayer.id];
    },

    convertLayersToObject: (
      layoutId,
      layerIds,
      layers,
      x,
      y,
      width,
      height,
      name,
      objectRole,
      rotation = 0,
    ) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target || layers.length === 0 || layerIds.length === 0) return null;

      const selectedIdSet = new Set(layerIds);
      const currentLayers = target.layers ?? [];
      const firstSelectedIndex = currentLayers.findIndex(
        (layer) => isSelectableArtworkLayer(layer) && selectedIdSet.has(layer.id),
      );
      if (firstSelectedIndex === -1) return null;

      const objectWidth = toObjectFrameSize(width);
      const objectHeight = toObjectFrameSize(height);
      const objectLayer: ArtworkObjectLayer = {
        id: generateLayerId('object'),
        type: 'OBJECT',
        mode: 'object',
        objectRole: objectRole ?? 'object',
        name,
        xCoordinate: x,
        yCoordinate: y,
        width: objectWidth,
        height: objectHeight,
        naturalWidth: objectWidth,
        naturalHeight: objectHeight,
        zCoordinate: firstSelectedIndex + 1,
        rotation,
        opacity: 100,
        transform: { flipX: false, flipY: false },
        layers: layers.map((layer) => cloneSelectableLayerWithNewIds(artworkLayerSet, layer)),
      };

      const nextLayers: AnyLayer[] = [];
      let inserted = false;
      currentLayers.forEach((layer, index) => {
        if (!inserted && index === firstSelectedIndex) {
          nextLayers.push(objectLayer);
          inserted = true;
        }
        if (isSelectableArtworkLayer(layer) && selectedIdSet.has(layer.id)) return;
        nextLayers.push(layer);
      });

      const renumbered = nextLayers.map((layer, index) => ({
        ...layer,
        zCoordinate: index + 1,
      }));

      set({
        ...selectAfterMutation(
          get() as unknown as CommonLayerHostState,
          layoutId,
          objectLayer.id,
          'object',
        ),
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: renumbered } : item,
        ),
        multiSelectionBoxRotation: 0,
      } as Partial<TState>);

      return objectLayer.id;
    },

    ungroupObjectLayer: (layoutId, layerId) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target) return [];

      const currentLayers = target.layers ?? [];
      const objectIndex = currentLayers.findIndex(
        (layer): layer is ArtworkObjectLayer =>
          isArtworkObjectLayer(layer) && layer.id === layerId && layer.objectRole === 'group',
      );
      if (objectIndex === -1) return [];

      const objectLayer = currentLayers[objectIndex] as ArtworkObjectLayer;
      const ungroupedLayers = objectLayer.layers.map((layer) =>
        bakeGroupRotationIntoChild(objectLayer, layer),
      );
      const nextLayers = [
        ...currentLayers.slice(0, objectIndex),
        ...ungroupedLayers,
        ...currentLayers.slice(objectIndex + 1),
      ].map((layer, index) => ({
        ...layer,
        zCoordinate: index + 1,
      }));

      set({
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: nextLayers } : item,
        ),
        activeLayoutId: layoutId,
        selectedLayoutIds: [layoutId],
        selectedLayers: ungroupedLayers.map((layer) => ({
          id: layer.id,
          mode: resolveSelectedLayerMode(artworkLayerSet, layer),
        })),
        primarySelectedLayerId: ungroupedLayers.at(-1)?.id ?? null,
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: false,
        propertyPanelActiveTab: 'design',
      } as Partial<TState>);

      return ungroupedLayers.map((layer) => layer.id);
    },

    releaseMask: (layoutId, maskGroupId) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target) return [];

      const currentLayers = target.layers ?? [];
      const maskIndex = currentLayers.findIndex(
        (layer): layer is ArtworkObjectLayer =>
          isArtworkObjectLayer(layer) && layer.id === maskGroupId && layer.objectRole === 'mask',
      );
      if (maskIndex === -1) return [];

      const maskGroup = currentLayers[maskIndex] as ArtworkObjectLayer;
      const releasedLayers = maskGroup.layers.map((layer) =>
        bakeGroupRotationIntoChild(maskGroup, layer),
      );
      const nextLayers = [
        ...currentLayers.slice(0, maskIndex),
        ...releasedLayers,
        ...currentLayers.slice(maskIndex + 1),
      ].map((layer, index) => ({
        ...layer,
        zCoordinate: index + 1,
      }));

      set({
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: nextLayers } : item,
        ),
        activeLayoutId: layoutId,
        selectedLayoutIds: [layoutId],
        selectedLayers: releasedLayers.map((layer) => ({
          id: layer.id,
          mode: resolveSelectedLayerMode(artworkLayerSet, layer),
        })),
        primarySelectedLayerId: releasedLayers.at(-1)?.id ?? null,
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: false,
        propertyPanelActiveTab: 'design',
      } as Partial<TState>);

      return releasedLayers.map((layer) => layer.id);
    },

    reorderLayer: (layoutId, layerId, mode) =>
      set((state) =>
        updateBoardLayers(state, layoutId, (layers) =>
          reorderLayers(artworkLayerSet, layers, layerId, mode),
        ),
      ),

    reorderLayerToIndex: (layoutId, layerId, targetIndex) =>
      set((state) =>
        updateBoardLayers(state, layoutId, (layers) =>
          reorderLayersToIndex(artworkLayerSet, layers, layerId, targetIndex),
        ),
      ),

    moveLayerToGroup: (layoutId, layerId, targetGroupId, targetIndex) =>
      set((state) =>
        updateBoardLayers(state, layoutId, (layers) =>
          moveLayerIntoGroup(
            artworkLayerSet,
            layers,
            layerId,
            targetGroupId,
            targetIndex,
            pullLayerIntoMaskShape,
          ),
        ),
      ),

    moveLayerToRoot: (layoutId, layerId, targetIndex) =>
      set((state) =>
        updateBoardLayers(state, layoutId, (layers) =>
          moveLayerToRootLevel(artworkLayerSet, layers, layerId, targetIndex),
        ),
      ),

    moveLayerAcrossLayouts: (sourceLayoutId, targetLayoutId, layerId, targetIndex) =>
      set((state) => {
        if (sourceLayoutId === targetLayoutId) return {} as Partial<TState>;

        const sourceItem = state.layoutItems.find((i) => String(i.id) === String(sourceLayoutId));
        const targetItem = state.layoutItems.find((i) => String(i.id) === String(targetLayoutId));
        if (!sourceItem?.layers || !targetItem) return {} as Partial<TState>;

        const sourceLayers = [
          ...(sourceItem.layers.filter(isSelectableArtworkLayer) as SelectableArtworkLayer[]),
        ];

        // R-L23: mask layer gốc không được di chuyển sang layout khác
        if (isMaskBaseLayer(sourceLayers, layerId)) return {} as Partial<TState>;

        const removeResult = removeLayerFromParentById(sourceLayers, layerId);
        if (!removeResult) return {} as Partial<TState>;

        // The virtual canvas stores world coordinates; boards store board-local
        // coordinates. Remap on canvas ↔ board moves so the layer lands where
        // the drop implies:
        //   canvas → board: center the layer inside the target board;
        //   board → canvas: board-local coords become world coords.
        const fromCanvas = sourceItem.isCanvas === true;
        const toCanvas = targetItem.isCanvas === true;
        let relocated = removeResult.layer;
        if (fromCanvas && !toCanvas) {
          relocated = {
            ...removeResult.layer,
            xCoordinate: Math.max(0, (targetItem.width - removeResult.layer.width) / 2),
            yCoordinate: Math.max(0, (targetItem.height - removeResult.layer.height) / 2),
          };
        } else if (!fromCanvas && toCanvas) {
          relocated = {
            ...removeResult.layer,
            xCoordinate: removeResult.layer.xCoordinate + (sourceItem.xCoordinate ?? 0),
            yCoordinate: removeResult.layer.yCoordinate + (sourceItem.yCoordinate ?? 0),
          };
        }

        // Insert into target layout at root level
        const targetLayers = [...(targetItem.layers ?? [])];
        const clampedIndex = Math.max(0, Math.min(targetIndex, targetLayers.length));
        targetLayers.splice(clampedIndex, 0, relocated);

        // Renumber z-coordinates for both layouts. The source must use
        // removeResult.newLayers — the layer was spliced out there; using
        // `sourceLayers` (the pre-removal copy) duplicates the layer.
        const renumberedSource = removeResult.newLayers.map((layer, order) => ({
          ...layer,
          zCoordinate: order + 1,
        }));
        const renumberedTarget = targetLayers.map((layer, order) => ({
          ...layer,
          zCoordinate: order + 1,
        }));

        return {
          ...selectAfterMutation(
            state,
            targetLayoutId,
            layerId,
            resolveSelectedLayerMode(artworkLayerSet, removeResult.layer),
          ),
          layoutItems: state.layoutItems.map((i) => {
            if (i.id === sourceLayoutId) return { ...i, layers: renumberedSource };
            if (i.id === targetLayoutId) return { ...i, layers: renumberedTarget };
            return i;
          }),
          multiSelectionBoxRotation: 0,
        } as Partial<TState>;
      }),

    copyLayer: (layoutId, layerId) => {
      const state = get() as unknown as CommonLayerHostState & ArtworkCommonLayerSlice;
      const sources = resolveBatchTargets(state, layoutId, layerId).flatMap((target) => {
        const item = state.layoutItems.find((i) => i.id === target.layoutId);
        const source = findNode(
          (item?.layers ?? []).filter(isSelectableArtworkLayer),
          target.layerId,
        );
        return source ? [structuredClone(source)] : [];
      });
      if (sources.length === 0) return;
      set({
        layerClipboard: sources,
        layoutClipboard: null,
      } as unknown as Partial<TState>);
      clearSystemClipboard();
    },

    pasteLayer: (targetLayoutId?: string) => {
      const { layerClipboard, layoutItems, activeLayoutId, camera } = get();
      if (!layerClipboard || layerClipboard.length === 0) return null;
      // Menu chuột phải layer truyền menu.layoutId → paste vào đúng layout vừa
      // chuột phải (và active hóa nó); ⌘V/paste toolbar không đối số → layout active.
      const layoutId = targetLayoutId ?? activeLayoutId;
      if (!layoutId) return null;
      const target = layoutItems.find((item) => item.id === layoutId);
      if (!target) return null;

      const offset = resolveLayerStackOffset(camera.zoom);
      const baseCount = (target.layers ?? []).length;
      const newLayers = layerClipboard.map(
        (source, index): SelectableArtworkLayer => ({
          ...cloneSelectableLayerWithNewIds(artworkLayerSet, source),
          xCoordinate: source.xCoordinate + offset,
          yCoordinate: source.yCoordinate + offset,
          zCoordinate: baseCount + index + 1,
        }),
      );

      set({
        ...selectCreatedLayers(
          get() as unknown as CommonLayerHostState,
          newLayers.map((layer) => ({ layoutId, layer })),
        ),
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: [...(item.layers ?? []), ...newLayers] } : item,
        ),
        layerClipboard: layerClipboard.map((source, index) => ({
          ...source,
          xCoordinate: newLayers[index].xCoordinate,
          yCoordinate: newLayers[index].yCoordinate,
        })),
      } as Partial<TState>);

      return newLayers.at(-1)?.id ?? null;
    },

    duplicateLayer: (layoutId, layerId) => {
      const state = get() as unknown as CommonLayerHostState & ArtworkCommonLayerSlice;
      const offset = resolveLayerStackOffset(get().camera.zoom);
      let layoutItems = get().layoutItems;
      const created: CreatedLayer[] = [];

      for (const target of resolveBatchTargets(state, layoutId, layerId)) {
        const item = layoutItems.find((i) => i.id === target.layoutId);
        if (!item) continue;
        const context = findNodeContext(
          (item.layers ?? []).filter(isSelectableArtworkLayer),
          target.layerId,
        );
        if (!context) continue;
        const source = context.layer;
        const parent = context.ancestors.at(-1) ?? null;

        const newLayer: SelectableArtworkLayer = {
          ...cloneSelectableLayerWithNewIds(artworkLayerSet, source),
          xCoordinate: source.xCoordinate + offset,
          yCoordinate: source.yCoordinate + offset,
          zCoordinate: (parent ? parent.layers.length : (item.layers ?? []).length) + 1,
        };

        const nextLayers = parent
          ? mapSelectableLayers(artworkLayerSet, item.layers, parent.id, (layer) =>
              isArtworkObjectLayer(layer)
                ? { ...layer, layers: [...layer.layers, newLayer] }
                : layer,
            )
          : [...(item.layers ?? []), newLayer];

        layoutItems = layoutItems.map((i) =>
          i.id === target.layoutId ? { ...i, layers: nextLayers } : i,
        );
        created.push({ layoutId: target.layoutId, layer: newLayer });
      }

      if (created.length === 0) return null;
      set({
        ...selectCreatedLayers(get() as unknown as CommonLayerHostState, created),
        layoutItems,
      } as Partial<TState>);

      return created.at(-1)?.layer.id ?? null;
    },

    moveLayer: (layoutId, layerId, x, y) =>
      set(
        (state) =>
          ({
            layoutItems: state.layoutItems.map((item) => {
              if (item.id !== layoutId) return item;
              return {
                ...item,
                layers: mapSelectableLayers(artworkLayerSet, item.layers, layerId, (layer) => ({
                  ...layer,
                  xCoordinate: x,
                  yCoordinate: y,
                })),
              };
            }),
          }) as Partial<TState>,
      ),

    moveLayers: (layoutId, moves) =>
      set(
        (state) =>
          ({
            layoutItems: state.layoutItems.map((item) => {
              if (item.id !== layoutId) return item;
              let layers = item.layers;
              for (const { id, x, y } of moves) {
                layers = mapSelectableLayers(artworkLayerSet, layers, id, (layer) => ({
                  ...layer,
                  xCoordinate: x,
                  yCoordinate: y,
                }));
              }
              return { ...item, layers };
            }),
          }) as Partial<TState>,
      ),

    moveLayerToLayout: (layerId, sourceLayoutId, targetLayoutId, x, y) => {
      const { layoutItems } = get();
      const source = layoutItems.find((item) => item.id === sourceLayoutId);
      const target = layoutItems.find((item) => item.id === targetLayoutId);
      if (!source || !target) return;

      const movingLayer = (source.layers ?? []).find(
        (layer): layer is SelectableArtworkLayer =>
          isSelectableArtworkLayer(layer) && layer.id === layerId,
      );
      if (!movingLayer) return;

      // Canvas layout has no bounds — its layers use world coordinates.
      const clampedX = target.isCanvas ? x : Math.max(0, Math.min(target.width, x));
      const clampedY = target.isCanvas ? y : Math.max(0, Math.min(target.height, y));

      const sourceIsDropped = source.isCanvas && (source.layers ?? []).length === 1;
      const relocatedLayer: SelectableArtworkLayer = {
        ...(sourceIsDropped ? withoutServerIdentity(movingLayer) : structuredClone(movingLayer)),
        xCoordinate: clampedX,
        yCoordinate: clampedY,
      };

      set({
        ...selectAfterMutation(
          get() as unknown as CommonLayerHostState,
          targetLayoutId,
          layerId,
          resolveSelectedLayerMode(artworkLayerSet, movingLayer),
        ),
        layoutItems: layoutItems.map((item) => {
          if (item.id === sourceLayoutId) {
            return {
              ...item,
              layers: (item.layers ?? []).filter((layer) => {
                if (isSelectableArtworkLayer(layer)) return layer.id !== layerId;
                const candidateId =
                  'clientId' in layer && typeof layer.clientId === 'string'
                    ? layer.clientId
                    : 'id' in layer
                      ? String(layer.id)
                      : undefined;
                return candidateId !== layerId;
              }),
            };
          }
          if (item.id === targetLayoutId) {
            return { ...item, layers: [...(item.layers ?? []), relocatedLayer] };
          }
          return item;
        }),
      } as Partial<TState>);
    },

    updateLayerBounds: (layoutId, layerId, patch) =>
      set(
        (state) =>
          ({
            layoutItems: state.layoutItems.map((item) =>
              item.id === layoutId
                ? {
                    ...item,
                    layers: mapSelectableLayers(artworkLayerSet, item.layers, layerId, (layer) =>
                      applyLayerBoundsPatch(layer, patch),
                    ),
                  }
                : item,
            ),
          }) as Partial<TState>,
      ),

    updateLeafLayersBounds: (targets, patch) => {
      if (targets.length === 0) return;
      const idsByLayout = new Map<string, Set<string>>();
      for (const { layoutId, layerId } of targets) {
        const ids = idsByLayout.get(layoutId) ?? new Set<string>();
        ids.add(String(layerId));
        idsByLayout.set(layoutId, ids);
      }
      set((state) => {
        let changed = false;
        const layoutItems = state.layoutItems.map((item) => {
          const ids = idsByLayout.get(item.id);
          if (!ids || !item.layers) return item;
          const layers = patchLeafLayers(item.layers, ids, patch);
          if (layers === item.layers) return item;
          changed = true;
          return { ...item, layers };
        });
        return (changed ? { layoutItems } : {}) as Partial<TState>;
      });
    },

    updateLayerTransform: (layoutId, layerId, patch) =>
      set(
        (state) =>
          ({
            layoutItems: state.layoutItems.map((item) =>
              item.id === layoutId
                ? {
                    ...item,
                    layers: mapSelectableLayers(artworkLayerSet, item.layers, layerId, (layer) => ({
                      ...layer,
                      transform: { ...layer.transform, ...patch },
                    })),
                  }
                : item,
            ),
          }) as Partial<TState>,
      ),
  };
}
