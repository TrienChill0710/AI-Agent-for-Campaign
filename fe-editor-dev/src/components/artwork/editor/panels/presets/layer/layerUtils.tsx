import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import { getLayerSearchTerms } from '@/components/artwork/editor/panels/presets/layer/layerName';
import { isMaskBaseLayer } from '@/lib/artwork/layerName';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */

export type LayerRank = 'single' | 'first' | 'secondary' | 'last';

export type CellState =
  | 'default'
  | 'hovered'
  | 'active'
  | 'activeHover'
  | 'selected'
  | 'selectedHover'
  | 'dropTarget'
  /** US-12H: group header là đích drop (kéo vào HOẶC kéo ra khỏi group) — nổi
   * bật hơn dropTarget thường để nhận diện group liên quan. */
  | 'groupDropTarget';

export const rankRadius: Record<LayerRank, string> = {
  single: 'rounded-lg',
  first: 'rounded-t-lg rounded-b-none',
  secondary: 'rounded-none',
  last: 'rounded-t-none rounded-b-lg',
};

/** Determine the visual rank (border radius) of a layer row based on tree position. */
export function getLayerRank(
  depth: number,
  isExpanded: boolean,
  hasChildren: boolean,
  isLast: boolean,
): LayerRank {
  if (isExpanded && hasChildren) return 'first';
  if (depth === 0) return 'single';
  return isLast ? 'last' : 'secondary';
}

/* ------------------------------------------------------------------ */
/*  Layer helpers                                                      */
/* ------------------------------------------------------------------ */

export function getLayerId(layer: ArtworkPersistedLayer): string {
  if (!('id' in layer)) return '';
  const id = layer.id;
  return typeof id === 'string' ? id : String(id ?? '');
}

export function getLayerType(layer: ArtworkPersistedLayer): string {
  return layer.type ?? 'LAYER';
}

/** Check if a layer has a locked or hidden restriction. */
export function isLayerRestricted(layer: ArtworkPersistedLayer, key: 'locked' | 'hidden'): boolean {
  return key in layer ? Boolean((layer as Record<string, unknown>)[key]) : false;
}

export function getLayerKind(layer: ArtworkPersistedLayer): ArtworkLayerKind {
  const type = getLayerType(layer).toUpperCase();
  switch (type) {
    case 'TEXT':
    case 'FONT':
      return 'text';
    case 'IMAGE':
    case 'CLIPART':
      return 'image';
    case 'PATTERN':
      return 'crossword';
    case 'SHAPE':
    case 'VECTOR':
    case 'MASK':
      return 'object';
    default:
      if ('mode' in layer && layer.mode) {
        return layer.mode as ArtworkLayerKind;
      }
      return 'object';
  }
}

/**
 * Xác định variant hiển thị của 1 row trong layer tree theo vị trí trong mask group.
 * 'header' = row chính của mask group; 'child' = layer con bị clip; 'base' = mask layer gốc (đáy).
 */
export type MaskRowVariant = 'header' | 'child' | 'base';

/**
 * Determine cell state with priority: selectedHover > selected > activeHover > active > hovered > default
 */
export function getCellState({
  isSelected,
  isHovered,
  isActive,
}: {
  isSelected: boolean;
  isHovered: boolean;
  isActive?: boolean;
}): CellState {
  if (isSelected && isHovered) return 'selectedHover';
  if (isSelected) return 'selected';
  if (isActive && isHovered) return 'activeHover';
  if (isActive) return 'active';
  if (isHovered) return 'hovered';
  return 'default';
}

/** Flatten all layers across layouts for range selection (depth-first, includes nested group children) */
export function flattenAllLayers(
  layouts: ArtworkLayoutItem[],
): { layoutId: string; layerId: string; layer: ArtworkPersistedLayer }[] {
  const result: { layoutId: string; layerId: string; layer: ArtworkPersistedLayer }[] = [];
  for (const layout of layouts) {
    const layoutId = String(layout.id);
    const bgLayerId = layoutId;
    result.push({
      layoutId,
      layerId: bgLayerId,
      layer: { id: bgLayerId, type: 'BACKGROUND' } as unknown as ArtworkPersistedLayer,
    });
    const traverse = (layers: ArtworkPersistedLayer[]) => {
      for (const child of layers) {
        result.push({
          layoutId,
          layerId: getLayerId(child),
          layer: child,
        });
        if (isLayerGroup(child)) {
          traverse(getLayerChildren(child));
        }
      }
    };
    traverse(layout.layers ?? []);
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Search filter                                                      */
/* ------------------------------------------------------------------ */

export interface SearchMatch {
  layoutId: string;
  layerId: string;
  layer: ArtworkPersistedLayer;
  layout: ArtworkLayoutItem;
  isMaskBase?: boolean;
}

/** Recursively collect matching layers inside a layer tree (groups included). */
function collectMatchingLayers(
  layers: ArtworkPersistedLayer[],
  layoutId: string,
  layout: ArtworkLayoutItem,
  lower: string,
  result: SearchMatch[],
) {
  for (const layer of layers) {
    const terms = getLayerSearchTerms(layer, layout.layers);
    if (terms.some((term) => term.toLowerCase().includes(lower))) {
      result.push({
        layoutId,
        layerId: getLayerId(layer),
        layer,
        layout,
        isMaskBase: isMaskBaseLayer(layer, layout.layers),
      });
    }
    if (isLayerGroup(layer)) {
      collectMatchingLayers(getLayerChildren(layer), layoutId, layout, lower, result);
    }
  }
}

/**
 * Filter all layers across layouts by a search keyword.
 * Case-insensitive substring match on the layer's name, kind label or personalize label.
 * Returns empty array if keyword is empty/whitespace-only.
 */
export function filterLayersBySearch(layouts: ArtworkLayoutItem[], keyword: string): SearchMatch[] {
  const lower = keyword.trim().toLowerCase();
  if (!lower) return [];

  const result: SearchMatch[] = [];

  for (const layout of layouts) {
    const layoutId = String(layout.id);

    // Match layout name itself (rendered as background row)
    if (layout.name.toLowerCase().includes(lower)) {
      const bgLayerId = layoutId;
      result.push({
        layoutId,
        layerId: bgLayerId,
        layer: {
          id: bgLayerId,
          type: 'BACKGROUND',
          name: layout.name,
        } as unknown as ArtworkPersistedLayer,
        layout,
      });
    }

    // Recursively search all layers including nested groups
    collectMatchingLayers(layout.layers ?? [], layoutId, layout, lower, result);
  }

  return result;
}

/* ------------------------------------------------------------------ */
/*  Canvas navigation                                                  */
/* ------------------------------------------------------------------ */

/** Get the center coordinates of a layer relative to the canvas. */
function getLayerCenter(
  layout: ArtworkLayoutItem,
  layer: ArtworkPersistedLayer,
): { x: number; y: number } {
  if (getLayerType(layer) === 'BACKGROUND') {
    return {
      x: layout.xCoordinate + layout.width / 2,
      y: layout.yCoordinate + layout.height / 2,
    };
  }
  const layerX = 'xCoordinate' in layer ? (layer.xCoordinate as number) : 0;
  const layerY = 'yCoordinate' in layer ? (layer.yCoordinate as number) : 0;
  const layerW = 'width' in layer ? (layer.width as number) : 0;
  const layerH = 'height' in layer ? (layer.height as number) : 0;
  return {
    x: layout.xCoordinate + layerX + layerW / 2,
    y: layout.yCoordinate + layerY + layerH / 2,
  };
}

/** Pan the canvas so the given layer is centered in the viewport. */
export function navigateToLayer(layout: ArtworkLayoutItem, layer: ArtworkPersistedLayer): void {
  const store = useArtworkEditorStore.getState();
  const { zoom } = store.camera;
  const center = getLayerCenter(layout, layer);

  const canvasViewport = document.querySelector('.konvajs-content');
  if (canvasViewport) {
    const bounds = canvasViewport.getBoundingClientRect();
    store.setCamera({
      x: bounds.width / 2 - center.x * zoom,
      y: bounds.height / 2 - center.y * zoom,
      zoom,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  Recursive layer search utilities                                   */
/* ------------------------------------------------------------------ */

/** Check if a layer is a group (OBJECT type with children) */
export function isLayerGroup(layer: ArtworkPersistedLayer): boolean {
  if (layer.type !== 'OBJECT') return false;
  const obj = layer as unknown as { layers?: unknown[] };
  return Array.isArray(obj.layers) && obj.layers.length > 0;
}

/** Get child layers of a group layer */
export function getLayerChildren(layer: ArtworkPersistedLayer): ArtworkPersistedLayer[] {
  if (!isLayerGroup(layer)) return [];
  return (layer as unknown as { layers: ArtworkPersistedLayer[] }).layers;
}

/** Recursively find a layer by ID in nested groups. Returns the layer and its depth. */
export function findLayerDeep(
  layers: readonly ArtworkPersistedLayer[],
  targetId: string,
  depth?: number,
): { layer: ArtworkPersistedLayer; depth: number; parentGroupId: string | null } | null {
  const currentDepth = depth ?? 0;
  for (const layer of layers) {
    if (getLayerId(layer) === targetId) {
      return { layer, depth: currentDepth, parentGroupId: null };
    }
    if (isLayerGroup(layer)) {
      const children = getLayerChildren(layer);
      const found = findLayerDeep(children, targetId, currentDepth + 1);
      if (found) {
        // If parentGroupId not yet set, this group is the direct parent
        return {
          ...found,
          parentGroupId: found.parentGroupId ?? getLayerId(layer),
        };
      }
    }
  }
  return null;
}

/**
 * Recursively find a layer and return all ancestor group IDs (from root to direct parent).
 */
export function findLayerAncestors(
  layers: readonly ArtworkPersistedLayer[],
  targetId: string,
): string[] | null {
  for (const layer of layers) {
    if (getLayerId(layer) === targetId) return [];
    if (isLayerGroup(layer)) {
      const children = getLayerChildren(layer);
      const ancestors = findLayerAncestors(children, targetId);
      if (ancestors !== null) {
        return [getLayerId(layer), ...ancestors];
      }
    }
  }
  return null;
}

/**
 * Find the depth of a layer in the tree (0 = root level).
 */
export function findLayerDepth(
  layers: readonly ArtworkPersistedLayer[],
  targetId: string,
  currentDepth?: number,
): number | null {
  const depth = currentDepth ?? 0;
  for (const layer of layers) {
    if (getLayerId(layer) === targetId) return depth;
    if (isLayerGroup(layer)) {
      const children = getLayerChildren(layer);
      const found = findLayerDepth(children, targetId, depth + 1);
      if (found !== null) return found;
    }
  }
  return null;
}

/**
 * Find which layout a layer belongs to by searching all layouts.
 */
export function findLayerLayout(
  layouts: ArtworkLayoutItem[],
  layerId: string,
): ArtworkLayoutItem | null {
  for (const layout of layouts) {
    if (String(layout.id) === layerId) return layout;
    const found = findLayerDeep(layout.layers ?? [], layerId);
    if (found) return layout;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Cross-layout pointer detection                                     */
/* ------------------------------------------------------------------ */

/**
 * Calculate the insertion index and drop indicator position for a cross-layout
 * drop by inspecting the DOM positions of layer rows within the target layout.
 */
function findCrossLayoutDropPosition(
  targetLayoutId: string,
  pointerY: number,
  scrollContainer: HTMLDivElement,
  layouts: ArtworkLayoutItem[],
): { insertIndex: number; indicatorTop: number } | null {
  const layoutIndex = layouts.findIndex((l) => String(l.id) === targetLayoutId);
  if (layoutIndex === -1) return null;

  const layout = layouts[layoutIndex];
  const bgLayerId = String(layout.id);

  const layerIds: string[] = [];
  for (const l of layout.layers ?? []) {
    layerIds.push(getLayerId(l as ArtworkPersistedLayer));
  }

  const scrollRect = scrollContainer.getBoundingClientRect();
  const scrollTop = scrollContainer.scrollTop;

  const layerRows: { id: string; rect: DOMRect }[] = [];
  for (const id of layerIds) {
    const el = document.querySelector(`[data-layer-row][data-id="${id}"]`);
    if (!el) continue;
    layerRows.push({ id, rect: el.getBoundingClientRect() });
  }

  if (layerRows.length === 0) {
    const layoutEl = document.querySelector(`[data-layer-row][data-id="${bgLayerId}"]`);
    if (!layoutEl) return null;
    const indicatorTop = layoutEl.getBoundingClientRect().bottom - scrollRect.top + scrollTop;
    return { insertIndex: 0, indicatorTop };
  }

  for (let i = 0; i < layerRows.length; i++) {
    const { rect } = layerRows[i];
    if (pointerY < rect.top + rect.height / 2) {
      const indicatorTop = rect.top - scrollRect.top + scrollTop;
      return { insertIndex: i, indicatorTop };
    }
  }

  const lastRect = layerRows[layerRows.length - 1].rect;
  const indicatorTop = lastRect.bottom - scrollRect.top + scrollTop;
  return { insertIndex: layerRows.length, indicatorTop };
}

export interface CrossLayoutTarget {
  layoutId: string;
  insertIndex: number;
  indicatorTop: number;
}

/**
 * Vùng đệm (px) vẽ lại 2 biên mỗi layout — pointer trong vùng này được coi là
 * KHÔNG thuộc layout nào (dead zone). Tránh lật qua lại layout liên tục khi
 * pointer dao động ngay tại biên giới giữa 2 layout (mỗi lần move optimistic
 * thay đổi rect → pointer rơi về layout cũ → move ngược → vòng lặp vô hạn).
 */
const CROSS_LAYOUT_EDGE_MARGIN = 10;

/**
 * Given the current pointer position, determine if the pointer is over a
 * layout other than `sourceLayoutId`. Returns the target layout and drop
 * position, or null if the pointer is still within the source layout.
 * Chống lật A→B→A do travel-latch bên useLayerDragAndDrop đảm nhiệm (anchor
 * theo toạ độ con trỏ, không theo rect) — hàm này chỉ giữ dead-zone đối xứng
 * 10px; KHÔNG dùng margin bất đối xứng theo rect nữa vì với layout thấp
 * (≤ ~50px) nó tạo vùng quay về RỖNG → kéo layer ra không lùi về được.
 */
export function detectCrossLayoutTarget(
  sourceLayoutId: string,
  pointerY: number | null,
  scrollContainer: HTMLDivElement | null,
  layouts: ArtworkLayoutItem[],
): CrossLayoutTarget | null {
  if (pointerY === null || !scrollContainer) return null;

  const scrollRect = scrollContainer.getBoundingClientRect();
  if (pointerY < scrollRect.top || pointerY > scrollRect.bottom) return null;

  for (const layout of layouts) {
    const layoutId = String(layout.id);
    if (layoutId === sourceLayoutId) continue;

    const bgLayerId = layoutId;
    const layoutEl = document.querySelector(`[data-layer-row][data-id="${bgLayerId}"]`);
    if (!layoutEl) continue;

    const elRect = layoutEl.getBoundingClientRect();
    // Dead zone: phải đi SÂU vào layout (cách biên trên ≥ margin) mới tính.
    if (pointerY < elRect.top + CROSS_LAYOUT_EDGE_MARGIN) continue;

    // Check if pointer is also below the next layout (if any) — đi sâu xuống
    // quá biên dưới (cách biên dưới layout kế ≥ margin) thuộc layout kế tiếp.
    const layoutIndex = layouts.findIndex((l) => String(l.id) === layoutId);
    if (layoutIndex < layouts.length - 1) {
      const nextLayout = layouts[layoutIndex + 1];
      const nextBgId = String(nextLayout.id);
      const nextEl = document.querySelector(`[data-layer-row][data-id="${nextBgId}"]`);
      if (nextEl && pointerY >= nextEl.getBoundingClientRect().top - CROSS_LAYOUT_EDGE_MARGIN) {
        continue;
      }
    }

    const pos = findCrossLayoutDropPosition(layoutId, pointerY, scrollContainer, layouts);
    if (!pos) return null;

    return { layoutId, insertIndex: pos.insertIndex, indicatorTop: pos.indicatorTop };
  }

  return null;
}
