import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import toast from '@/components/system/Toast/Toast';
import {
  LAYOUT_PASTE_SIZE_MISMATCH_TOAST,
  MAX_ARTWORK_LAYOUTS,
  MAX_LAYOUT_CREATED_TOAST,
} from '@/constants/artworkEditor.constants';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { findNodeContext, flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { calendarLinkOf } from '@/layerPlugins/calendar/data/commands';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import {
  createArtworkTextLayerSlice,
  type ArtworkTextLayerSlice,
} from '@/stores/artwork/textLayerSlice';
import {
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import {
  createArtworkVectorLayerSlice,
  type ArtworkVectorLayerSlice,
} from '@/stores/artwork/vectorLayerSlice';
import {
  createArtworkCommonLayerSlice,
  type ArtworkCommonLayerSlice,
} from '@/stores/artwork/commonLayerSlice';
import { resolveLayerStackOffset } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import {
  createArtworkPageSlice,
  type ArtworkPageSlice,
  type PendingPageOperation,
} from '@/stores/artwork/pageSlice';
import type { ArtworkPageMeta } from '@makeit-pod/core/artwork/pages/artworkPages';
import {
  EMPTY_MARQUEE_HIT_LAYER_IDS,
  SELECTION_RESET,
  selectionAfterRestore,
  snapFrom,
} from '@/stores/artwork/artworkSnapshot';
import { pageUndoHistoryRegistry } from '@/stores/artwork/pageUndoHistoryRegistry';
import { removeSelectableLayerDeep } from '@makeit-pod/core/artwork/commands/layerTree';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import {
  CANVAS_LAYOUT_ID,
  DEFAULT_LAYOUT_BACKGROUND,
} from '@makeit-pod/core/artwork/model/layoutDefaults';
import {
  collapseEqualHistory,
  deepEqual,
  withUndoRedo,
  type UndoRedoSlice,
} from '@/stores/middleware/withUndoRedo';
import type { TabId } from '@/types/artwork.types';
import type {
  ArtworkLayoutBackgroundConfig,
  ArtworkLayoutCamera,
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayerKind } from '@makeit-pod/core/artwork/model/layerKind';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { cloneLayersWithNewIds } from '@makeit-pod/core/artwork/commands/cloneLayers';
import {
  artworkTextWarps,
  artworkLayerSet,
  getArtworkLayerKind,
  isSelectableArtworkLayer,
} from '@/lib/artwork/layerSet';
import { hasLayerName, isMaskBaseLayerId, layerNamePatch } from '@/lib/artwork/layerName';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import { normalizeArtworkGroupFrames } from '@makeit-pod/core/artwork/commands/groupFrames';
import { isAutoCommitHeld, releaseAutoCommitHolds } from '@/lib/artwork/autoCommitHold';
import { canvasGestureState } from '@/lib/artwork/canvasGestureState';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';
import {
  layoutItemsToNodes,
  nodesToLayoutItems,
} from '@makeit-pod/core/artwork/model/scenegraphMigrate';
import { clearPatternImageInLayoutItems } from '@makeit-pod/core/artwork/commands/clearPatternImageUsage';
import {
  clearArtworkAssetInLayoutItems,
  type ArtworkAssetLayerReset,
} from '@makeit-pod/core/artwork/commands/clearArtworkAssetUsage';
import { resetFontFamilyInLayoutItems } from '@makeit-pod/core/artwork/commands/fontFamilyUsage';
import { patchLayerConfigInLayoutItems } from '@makeit-pod/core/artwork/commands/layerConfig';
import {
  patchSharedLayerConfigInLayoutItems,
  resolveSharedLayerSyncId,
  setLayersSharedInLayoutItems,
} from '@makeit-pod/core/artwork/commands/sharedLayers';
import { resetPersonalizeConfigInLayoutItems } from '@makeit-pod/core/artwork/commands/personalizeConfig';
import {
  applySourceSizesToLayoutItems,
  type SourceSize,
} from '@makeit-pod/core/artwork/commands/sourceSizes';
import { getFontDefaultWeight, isFontWeightAvailable } from '@/constants/artwork.constants';
import type { ArtworkEditorSnapshot } from '@makeit-pod/core/artwork/model/document';
import { isCanvasLayout } from '@makeit-pod/core/artwork/model/layoutPredicates';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { clearSystemClipboard } from '@/utils/artworkEditor.util';
import { dropDetachedSharedLayerIds } from '@/lib/artwork/dropDetachedSharedLayerIds';

/**
 * Single gate for every layout-creation path (add/duplicate/paste): toasts
 * the layout limit and returns false when adding `count` boards would
 * exceed {@link MAX_ARTWORK_LAYOUTS} (the virtual canvas layout does not count).
 * Store actions that create boards must call this before mutating.
 */
function assertCanAddBoards(layoutItems: readonly ArtworkLayoutItem[], count: number): boolean {
  const boardCount = layoutItems.filter((l) => !l.isCanvas).length;
  if (boardCount + count > MAX_ARTWORK_LAYOUTS) {
    toast.warn(MAX_LAYOUT_CREATED_TOAST);
    return false;
  }
  return true;
}

/**
 * Size is per page: all boards on a page share one size (see `resizeArtworkCanvas`).
 * Blocks (with an error toast) pasting boards whose size differs from the page's.
 */
function assertMatchesPageSize(
  layoutItems: readonly ArtworkLayoutItem[],
  incoming: readonly ArtworkLayoutItem[],
): boolean {
  const pageBoard = layoutItems.find((item) => !item.isCanvas);
  if (!pageBoard) return true;
  const mismatch = incoming.some(
    (item) =>
      !item.isCanvas && (item.width !== pageBoard.width || item.height !== pageBoard.height),
  );
  if (mismatch) {
    toast.danger(LAYOUT_PASTE_SIZE_MISMATCH_TOAST);
    return false;
  }
  return true;
}

function hexToRgbaCss(hex: string, opacityPercent: number): string {
  const clean = hex.replace('#', '').padEnd(6, '0');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(100, opacityPercent)) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Returns a CSS `background` shorthand value (color or linear-gradient) for a layout
 * background config. Returns `'transparent'` for the transparent mode.
 */
export function resolveLayoutBackgroundCss(
  background: ArtworkLayoutBackgroundConfig | undefined,
): string {
  const bg = background ?? DEFAULT_LAYOUT_BACKGROUND;
  if (bg.mode === 'transparent') return 'transparent';
  if (bg.mode === 'white') return '#FFFFFF';
  if (bg.mode === 'black') return '#18181B';

  if (bg.customMode === 'gradient') {
    const { start, end } = bg.customGradient;
    return `linear-gradient(to right, ${hexToRgbaCss(start.color, start.opacity)}, ${hexToRgbaCss(end.color, end.opacity)})`;
  }

  return hexToRgbaCss(bg.customColorHex, bg.customOpacity);
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').padEnd(6, '0');
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function perceivedBrightness(hex: string): number {
  const { r, g, b } = parseHexRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function resolveLayoutBackgroundColor(
  background: ArtworkLayoutBackgroundConfig | undefined,
): string {
  const bg = background ?? DEFAULT_LAYOUT_BACKGROUND;
  if (bg.mode === 'white' || bg.mode === 'transparent') return '#FFFFFF';
  if (bg.mode === 'black') return '#18181B';
  if (bg.customMode === 'gradient') {
    const start = parseHexRgb(bg.customGradient.start.color);
    const end = parseHexRgb(bg.customGradient.end.color);
    const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
    return `#${toHex((start.r + end.r) / 2)}${toHex((start.g + end.g) / 2)}${toHex((start.b + end.b) / 2)}`;
  }
  return bg.customColorHex;
}

export function resolveContrastStrokeColor(
  background: ArtworkLayoutBackgroundConfig | undefined,
): string {
  if (!background) return '#000000';
  return perceivedBrightness(resolveLayoutBackgroundColor(background)) >= 128
    ? '#000000'
    : '#FFFFFF';
}

const FIGMA_PLACEHOLDER_PATTERNS = [/^implement this design from figma\.?$/i, /figma\.com/i];

function normalizeTitle(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return fallback;
  if (FIGMA_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed))) return fallback;
  return trimmed;
}

export type ArtworkLayoutDirection = 'top' | 'right' | 'bottom' | 'left';
export type ArtworkCanvasTool = 'select' | 'hand';
export type ArtworkLayoutArrangeMode = 'horizontal' | 'vertical' | 'grid';
export const DEFAULT_LAYOUT_ARRANGE_GAP = 80;
export const LAYOUT_GAP_RATIO = 0.5;
export const LAYOUT_MIN_GAP = 120;
export const LAYOUT_MAX_GAP = 600;

// Initial board position chosen so the default camera frames Layout #1 in the centre.
const INITIAL_LAYOUT_ITEMS: ArtworkLayoutItem[] = [
  // Virtual canvas layout — holds free-floating layers outside any board.
  // Rendered above all boards; not exported; not deletable/movable.
  {
    id: CANVAS_LAYOUT_ID,
    name: 'Canvas',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 0,
    height: 0,
    zCoordinate: 0,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    hidden: false,
    locked: false,
    isCanvas: true,
  },
  {
    id: 'layout-1',
    name: 'Layout #1',
    xCoordinate: 438,
    yCoordinate: 40,
    width: 500,
    height: 500,
    zCoordinate: 1,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    hidden: false,
    locked: false,
  },
];

const INITIAL_SCENEGRAPH = layoutItemsToNodes(INITIAL_LAYOUT_ITEMS);

const DIRECTION_PRIORITY: readonly ArtworkLayoutDirection[] = ['right', 'bottom', 'top', 'left'];

type Rect = Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate' | 'width' | 'height'>;

function computeGapFromDimension(avgDimension: number): number {
  const gap = avgDimension * LAYOUT_GAP_RATIO;
  return Math.min(Math.max(gap, LAYOUT_MIN_GAP), LAYOUT_MAX_GAP);
}

function computeLayoutGap(rect: Rect): number {
  return computeGapFromDimension((rect.width + rect.height) / 2);
}

function computeLayoutGapFromItems(items: readonly Rect[]): number {
  if (items.length === 0) return LAYOUT_MIN_GAP;
  const avgDimension = items.reduce((sum, r) => sum + (r.width + r.height) / 2, 0) / items.length;
  return computeGapFromDimension(avgDimension);
}

export function computeAdjacentPosition(
  source: Rect,
  direction: ArtworkLayoutDirection,
  gap?: number,
): Rect {
  const computedGap = gap ?? computeLayoutGap(source);
  const { xCoordinate, yCoordinate, width, height } = source;
  switch (direction) {
    case 'top':
      return {
        xCoordinate,
        yCoordinate: yCoordinate - height - computedGap,
        width,
        height,
      };
    case 'right':
      return {
        xCoordinate: xCoordinate + width + computedGap,
        yCoordinate,
        width,
        height,
      };
    case 'bottom':
      return {
        xCoordinate,
        yCoordinate: yCoordinate + height + computedGap,
        width,
        height,
      };
    case 'left':
      return {
        xCoordinate: xCoordinate - width - computedGap,
        yCoordinate,
        width,
        height,
      };
  }
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return !(
    a.xCoordinate + a.width <= b.xCoordinate ||
    b.xCoordinate + b.width <= a.xCoordinate ||
    a.yCoordinate + a.height <= b.yCoordinate ||
    b.yCoordinate + b.height <= a.yCoordinate
  );
}

// How close (world px) a dragged edge must be to a neighbour's edge/centre/gap-offset
// before it snaps onto it.
export const LAYOUT_SNAP_THRESHOLD = 8;

/**
 * Snaps one axis of a dragged rect. Returns the nearest snap target (a neighbour's leading
 * edge, trailing edge, centre, or a gap-spaced adjacent slot) within `threshold`, else `start`.
 */
function snapAxisStart(
  start: number,
  size: number,
  neighbours: readonly { start: number; size: number }[],
  gap: number,
  threshold: number,
): number {
  let bestStart = start;
  let bestDist = threshold;
  for (const n of neighbours) {
    const nEnd = n.start + n.size;
    const candidates = [
      n.start, // align leading edges
      nEnd - size, // align trailing edges
      n.start + n.size / 2 - size / 2, // align centres
      n.start - gap - size, // sit just before the neighbour (with gap)
      nEnd + gap, // sit just after the neighbour (with gap)
    ];
    for (const candidate of candidates) {
      const dist = Math.abs(start - candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestStart = candidate;
      }
    }
  }
  return bestStart;
}

/**
 * Snaps a dragged rect to align/space neatly against the other layouts, independently per axis.
 */
export function snapDraggedRect(
  rect: Rect,
  others: readonly Rect[],
  gap?: number,
  threshold: number = LAYOUT_SNAP_THRESHOLD,
): { xCoordinate: number; yCoordinate: number } {
  const computedGap = gap ?? computeLayoutGap(rect);
  return {
    xCoordinate: snapAxisStart(
      rect.xCoordinate,
      rect.width,
      others.map((o) => ({ start: o.xCoordinate, size: o.width })),
      computedGap,
      threshold,
    ),
    yCoordinate: snapAxisStart(
      rect.yCoordinate,
      rect.height,
      others.map((o) => ({ start: o.yCoordinate, size: o.height })),
      computedGap,
      threshold,
    ),
  };
}

export function getBlockedDirections(
  source: ArtworkLayoutItem,
  allLayouts: readonly ArtworkLayoutItem[],
  gap?: number,
): Set<ArtworkLayoutDirection> {
  const blocked = new Set<ArtworkLayoutDirection>();
  for (const direction of DIRECTION_PRIORITY) {
    const target = computeAdjacentPosition(source, direction, gap);
    if (allLayouts.some((other) => other.id !== source.id && rectsOverlap(other, target))) {
      blocked.add(direction);
    }
  }
  return blocked;
}

export function nextLayoutNumber(items: readonly ArtworkLayoutItem[]): number {
  let max = 0;
  for (const item of items) {
    const match = item.name.match(/^Layout #(\d+)$/);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return max + 1;
}

function getNextLayoutZIndex(items: readonly ArtworkLayoutItem[]): number {
  return items.reduce((max, item) => Math.max(max, item.zCoordinate ?? 0), 0) + 1;
}

export interface ArtworkEditorState
  extends UndoRedoSlice<ArtworkEditorSnapshot>,
    ArtworkCommonLayerSlice,
    ArtworkTextLayerSlice,
    ArtworkVectorLayerSlice,
    ArtworkPageSlice {
  addImageLayer: (
    layoutId: string,
    x: number,
    y: number,
    src?: string,
    config?: Record<string, unknown>,
    width?: number,
    height?: number,
    /** The source file's facts: natural size and stored ids. */
    source?: Pick<
      ArtworkImageLayer,
      'naturalWidth' | 'naturalHeight' | 'assetId' | 'artworkAssetId'
    >,
  ) => string | null;
  addVectorLayer: (
    layoutId: string,
    x: number,
    y: number,
    options?: {
      src?: string;
      assetId?: number;
      naturalWidth?: number;
      naturalHeight?: number;
      isMonochrome?: boolean;
      config?: Record<string, unknown>;
      width?: number;
      height?: number;
    },
  ) => string | null;
  layoutItems: ArtworkLayoutItem[];
  /** Scenegraph nodes — mirrors layoutItems as flat Map for agent getNodeById. */
  nodes: Record<string, SceneNode>;
  rootIds: string[];
  activeLayoutId: string;
  selectedLayoutIds: string[];
  hydrationEpoch: number;
  /** Layer currently hovered in the layer panel (syncs hover effect to canvas). */
  hoveredLayerId: string | null;
  setHoveredLayerId: (id: string | null) => void;
  dropTargetLayerId: string | null;
  setDropTargetLayerId: (id: string | null) => void;
  /**
   * Layers under the marquee while it is being dragged. Drawn with the hover
   * border as a live preview; the selection itself is committed on release.
   */
  marqueeHitLayerIds: ReadonlySet<string>;
  setMarqueeHitLayerIds: (ids: ReadonlySet<string>) => void;
  activeTool: ArtworkCanvasTool;
  /** In-memory clipboard — not persisted in undo snapshots. */
  layoutClipboard: {
    snapshots: ArtworkLayoutItem[];
  } | null;
  /** In-memory property clipboard — not persisted in undo snapshots.
   *  Copy toàn bộ properties của layout: size + background + trạng thái +
   *  snapshot các layer (paste sẽ clone id mới + thêm vào layout).
   *  offsetX/Y: độ lệch tích lũy đã áp cho lần paste gần nhất (cascade giống paste
   *  layer — mỗi lần paste lệch thêm resolveLayerStackOffset(zoom)). */
  propertyClipboard: {
    width: number;
    height: number;
    background: ArtworkLayoutBackgroundConfig;
    hidden: boolean;
    locked: boolean;
    layers: ArtworkPersistedLayer[];
    offsetX: number;
    offsetY: number;
  } | null;
  /**
   * UI-only flag: the user has dismissed the Text property panel for the current text selection
   * (e.g. closed the Text tool). The panel is open-by-default whenever a single text layer is
   * selected; this flag is the one bit of imperative intent the panel visibility can't derive
   * from selection alone. Any selection-changing action resets it so a fresh selection reopens
   * the panel. Read it only through {@link selectActivePropertyPanel}, never directly.
   */
  textPanelDismissed: boolean;
  /** Explicitly mark the Text property panel dismissed/undismissed for the current selection. */
  setTextPanelDismissed: (dismissed: boolean) => void;
  setActiveTool: (tool: ArtworkCanvasTool) => void;
  setActiveLayoutId: (id: string) => void;
  setSelectedLayoutIds: (ids: string[], activeLayoutId?: string) => void;
  clearSelection: () => void;
  setOptimisticSelectedLayerId: (id: string | null) => void;
  setLayoutBackground: (layoutId: string, patch: Partial<ArtworkLayoutBackgroundConfig>) => void;
  getLayoutBackground: (layoutId: string) => ArtworkLayoutBackgroundConfig;
  addLayout: (sourceLayoutId?: string, direction?: ArtworkLayoutDirection) => string | null;
  duplicateLayouts: (ids: string[]) => string[];
  arrangeLayouts: (ids: string[], mode: ArtworkLayoutArrangeMode) => void;
  deleteLayout: (id: string) => string | null;
  deleteLayouts: (ids: string[]) => string | null;
  renameLayout: (id: string, name: string) => void;
  renameLayer: (layoutId: string, layerId: string, name: string) => void;
  moveLayout: (id: string, x: number, y: number) => void;
  moveLayouts: (ids: string[], anchorId: string, x: number, y: number) => void;
  copyLayouts: (ids: string[]) => void;
  pasteLayouts: () => string[];
  copyLayoutProperties: (id: string) => void;
  pasteLayoutProperties: (ids: string[]) => void;
  toggleLayoutsHidden: (ids: string[]) => void;
  toggleLayoutsLocked: (ids: string[]) => void;
  /** Toggle lock state of a single layer within a layout. */
  toggleLayerLocked: (layoutId: string, layerId: string) => void;
  /** Toggle hidden state of a single layer within a layout. */
  toggleLayerHidden: (layoutId: string, layerId: string) => void;
  setLayersShared: (layoutId: string, layerIds: readonly string[], shared: boolean) => void;
  /** Resize every layout to the given dimensions (preserves position/layers). */
  resizeArtworkCanvas: (width: number, height: number) => void;
  /**
   * Records the canvas as a history entry. `amend` folds it into the current
   * entry instead (no new undo step) — for derived corrections, see
   * `applyLayoutCorrection`.
   */
  commitCanvas: (options?: { amend?: boolean }) => void;
  /** Reset every text/crossword layer (all layouts, nested groups) that uses this pattern image. */
  clearPatternImage: (imageSrc: string) => void;
  /** Reset every text/crossword layer (all layouts, nested groups) that uses this font family. */
  resetFontFamily: (family: string) => void;
  /** Reset every layer (all layouts, history, pages) that references a deleted artwork asset. */
  clearArtworkAsset: (artworkAssetId: number, reset: ArtworkAssetLayerReset) => void;
  discardLayer: (layoutId: string, layerId: string) => void;
  /**
   * Write measured natural sizes into image/vector layers (all pages, history), keyed by
   * `sourceSizeKey`. Not an edit: no undo step, no page marked dirty.
   */
  applySourceSizes: (sizes: ReadonlyMap<string, SourceSize>) => void;
  /**
   * Merge `patch` into one layer's `config` on the live page and in every history snapshot, so
   * undo/redo never revert it: no undo step, the page is marked dirty.
   */
  updateLayerConfig: (layoutId: string, layerId: string, patch: Record<string, unknown>) => void;
  /**
   * Reset the settings under switched-off Personalize toggles on every page and in every history
   * snapshot, as a save persists them: no undo step, no page marked dirty.
   */
  resetPersonalizeConfigs: () => void;
  /** Replace the whole canvas with a loaded snapshot and anchor it as the undo baseline. */
  hydrate: (snapshot: ArtworkEditorSnapshot) => void;

  // ── Draft autosave baseline (NOT persisted in undo/redo snapshots) ─────────
  /**
   * Content key of the last content the SERVER is known to hold (post-hydrate,
   * post-restore, post-save). The draft autosave skips writing a draft whose
   * content key equals this — a draft for already-persisted content would
   * resurrect the recovery prompt after a real save. Updated by
   * `useArtworkDocument` alongside its own `lastSavedContentRef`.
   */
  persistedContentKey: string | null;
  setPersistedContentKey: (key: string | null) => void;

  // ── Camera / viewport state (NOT persisted in undo/redo snapshots) ─────────
  /** Viewport pan/zoom. Lives in the store so only camera subscribers re-render on pan/zoom. */
  camera: ArtworkLayoutCamera;
  /** Update the camera. Supports a direct value or a functional updater `(prev) => next`. */
  setCamera: (
    next: ArtworkLayoutCamera | ((prev: ArtworkLayoutCamera) => ArtworkLayoutCamera),
  ) => void;
  /** Whether the viewport is currently being panned via pointer drag. */
  isPanning: boolean;
  setIsPanning: (isPanning: boolean) => void;
  /** True while a programmatic camera animation runs; heavy async content waits for it to settle. */
  isCameraAnimating: boolean;
  /** Camera zoom when the running animation started; read through `selectSettledCameraZoom`. */
  cameraAnimationStartZoom: number;
  setIsCameraAnimating: (isCameraAnimating: boolean) => void;
  /** Board-space top-left of the draggable buyer preview while Personalize mode is open. */
  buyerPreviewOrigin: { x: number; y: number } | null;
  setBuyerPreviewOrigin: (buyerPreviewOrigin: { x: number; y: number } | null) => void;

  // ── Property panel tab state (NOT persisted in undo/redo snapshots) ──────
  /**
   * Currently active tab of the property panel (Design / Personalize).
   * `null` when no single-layer panel is mounted. Lives in the store so the
   * Buyer preview overlay can derive its visibility from the active tab
   * instead of relying on PersonalizeTab unmount side-effects.
   * Reset to `'design'` whenever the selection changes (see {@link selectLayer},
   * {@link clearSelection}, etc.) per US-09. Re-selecting the same layer keeps
   * the current tab so drag-end selects do not close the buyer preview.
   */
  propertyPanelActiveTab: TabId | null;
  setPropertyPanelActiveTab: (tab: TabId) => void;
  /** Layout whose root layers are being picked in the "Create shared layer" panel; `null` otherwise. */
  sharedLayerPickLayoutId: string | null;
  enterSharedLayerPick: (layoutId: string) => void;
  /** Leaves pick mode; reselects the picked layout unless `keepSelection` is set. */
  exitSharedLayerPick: (options?: { keepSelection?: boolean }) => void;
}

function average(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Trailing ` (Copy)` / ` (Copy) (N)` added by a previous duplicate/paste. */
const DUPLICATE_SUFFIX_RE = / \(Copy\)(?: \(\d+\))?$/;

function buildDuplicateName(sourceName: string, takenNames: Set<string>): string {
  // Duplicating a copy numbers it ("X (Copy) (1)") instead of nesting "(Copy) (Copy)",
  // so repeated Ctrl+D never grows the name without bound.
  const baseName = sourceName.replace(DUPLICATE_SUFFIX_RE, '');
  const firstCandidate = `${baseName} (Copy)`;
  if (!takenNames.has(firstCandidate)) {
    takenNames.add(firstCandidate);
    return firstCandidate;
  }

  let index = 1;
  while (true) {
    const candidate = `${baseName} (Copy) (${index})`;
    if (!takenNames.has(candidate)) {
      takenNames.add(candidate);
      return candidate;
    }
    index += 1;
  }
}

function findFreeClusterOffset(
  cluster: readonly Rect[],
  occupied: readonly Rect[],
  gap?: number,
): { dx: number; dy: number } {
  // Shift the entire cluster by the same (dx, dy) so the relative arrangement
  // (grid, L-shape, vertical, horizontal, ad-hoc) is preserved.
  const minX = Math.min(...cluster.map((rect) => rect.xCoordinate));
  const maxX = Math.max(...cluster.map((rect) => rect.xCoordinate + rect.width));
  const minY = Math.min(...cluster.map((rect) => rect.yCoordinate));
  const maxY = Math.max(...cluster.map((rect) => rect.yCoordinate + rect.height));
  const computedGap = gap ?? computeLayoutGapFromItems(cluster);
  const stepX = maxX - minX + computedGap;
  const stepY = maxY - minY + computedGap;
  let dx = stepX;
  let dy = 0;

  const hasCollision = () =>
    cluster.some((rect) =>
      occupied.some((other) =>
        rectsOverlap(other, {
          xCoordinate: rect.xCoordinate + dx,
          yCoordinate: rect.yCoordinate + dy,
          width: rect.width,
          height: rect.height,
        }),
      ),
    );

  while (hasCollision()) {
    dx += stepX;
    if (dx > 100000) {
      dx = stepX;
      dy += stepY;
    }
  }

  return { dx, dy };
}

function arrangeHorizontally(
  selectedItems: readonly ArtworkLayoutItem[],
  gap?: number,
): Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>> {
  const orderedItems = [...selectedItems].sort(
    (a, b) => a.xCoordinate - b.xCoordinate || a.yCoordinate - b.yCoordinate,
  );
  const anchorY = average(orderedItems.map((item) => item.yCoordinate));
  let currentX = Math.min(...orderedItems.map((item) => item.xCoordinate));
  const computedGap = gap ?? computeLayoutGapFromItems(orderedItems);
  const nextPositions = new Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>>();

  for (const item of orderedItems) {
    nextPositions.set(item.id, { xCoordinate: currentX, yCoordinate: anchorY });
    currentX += item.width + computedGap;
  }

  return nextPositions;
}

function arrangeVertically(
  selectedItems: readonly ArtworkLayoutItem[],
  gap?: number,
): Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>> {
  const orderedItems = [...selectedItems].sort(
    (a, b) => a.yCoordinate - b.yCoordinate || a.xCoordinate - b.xCoordinate,
  );
  const anchorX = average(orderedItems.map((item) => item.xCoordinate));
  let currentY = Math.min(...orderedItems.map((item) => item.yCoordinate));
  const computedGap = gap ?? computeLayoutGapFromItems(orderedItems);
  const nextPositions = new Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>>();

  for (const item of orderedItems) {
    nextPositions.set(item.id, { xCoordinate: anchorX, yCoordinate: currentY });
    currentY += item.height + computedGap;
  }

  return nextPositions;
}

function arrangeAsGrid(
  selectedItems: readonly ArtworkLayoutItem[],
  gap?: number,
): Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>> {
  const orderedItems = [...selectedItems].sort(
    (a, b) => a.yCoordinate - b.yCoordinate || a.xCoordinate - b.xCoordinate,
  );
  const columnCount = Math.max(1, Math.ceil(Math.sqrt(orderedItems.length)));
  const rowCount = Math.ceil(orderedItems.length / columnCount);
  const columnWidths = Array.from({ length: columnCount }, () => 0);
  const rowHeights = Array.from({ length: rowCount }, () => 0);
  const computedGap = gap ?? computeLayoutGapFromItems(orderedItems);

  orderedItems.forEach((item, index) => {
    const columnIndex = index % columnCount;
    const rowIndex = Math.floor(index / columnCount);
    columnWidths[columnIndex] = Math.max(columnWidths[columnIndex], item.width);
    rowHeights[rowIndex] = Math.max(rowHeights[rowIndex], item.height);
  });

  const startX = Math.min(...orderedItems.map((item) => item.xCoordinate));
  const startY = Math.min(...orderedItems.map((item) => item.yCoordinate));
  const nextPositions = new Map<string, Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate'>>();

  orderedItems.forEach((item, index) => {
    const columnIndex = index % columnCount;
    const rowIndex = Math.floor(index / columnCount);
    const x =
      startX +
      columnWidths.slice(0, columnIndex).reduce((sum, width) => sum + width + computedGap, 0);
    const y =
      startY + rowHeights.slice(0, rowIndex).reduce((sum, height) => sum + height + computedGap, 0);
    nextPositions.set(item.id, { xCoordinate: x, yCoordinate: y });
  });

  return nextPositions;
}

function getNextActiveLayoutId(
  layoutItems: readonly ArtworkLayoutItem[],
  remainingItems: readonly ArtworkLayoutItem[],
  deletedIds: Set<string>,
  activeLayoutId: string,
): string {
  if (!deletedIds.has(activeLayoutId)) return activeLayoutId;

  const firstDeletedIndex = layoutItems.findIndex((item) => deletedIds.has(item.id));
  if (firstDeletedIndex === -1) return remainingItems[0]?.id ?? '';

  return remainingItems[Math.max(0, firstDeletedIndex - 1)]?.id ?? remainingItems[0]?.id ?? '';
}

/** Deep-find a persisted layer by id, including nested group children. */
function findPersistedLayerDeep(
  layers: ArtworkPersistedLayer[],
  layerId: string,
): ArtworkPersistedLayer | null {
  for (const layer of layers) {
    const id = 'id' in layer ? String((layer as { id?: unknown }).id ?? '') : '';
    if (id === layerId) return layer;
    if (isArtworkObjectLayer(layer as { type?: string }) && 'layers' in layer) {
      const found = findPersistedLayerDeep(
        (layer as unknown as { layers: ArtworkPersistedLayer[] }).layers,
        layerId,
      );
      if (found) return found;
    }
  }
  return null;
}

/** Collect every nested layer id in a subtree (each id plus all descendants). */
function collectNestedLayerIds(layers: ArtworkPersistedLayer[]): string[] {
  const ids: string[] = [];
  for (const layer of layers) {
    const id = 'id' in layer ? String((layer as { id?: unknown }).id ?? '') : '';
    if (id) ids.push(id);
    if (isArtworkObjectLayer(layer as { type?: string }) && 'layers' in layer) {
      ids.push(
        ...collectNestedLayerIds((layer as unknown as { layers: ArtworkPersistedLayer[] }).layers),
      );
    }
  }
  return ids;
}

/** Layer-selection reset applied when a hide action orphans the selection (US-12D EC-07). */
const LAYER_DESELECT_PATCH: Pick<
  ArtworkEditorState,
  | 'selectedLayers'
  | 'primarySelectedLayerId'
  | 'optimisticSelectedLayerId'
  | 'multiSelectionBoxRotation'
  | 'textPanelDismissed'
  | 'propertyPanelActiveTab'
> = {
  selectedLayers: [],
  primarySelectedLayerId: null,
  optimisticSelectedLayerId: null,
  multiSelectionBoxRotation: 0,
  textPanelDismissed: false,
  propertyPanelActiveTab: null,
};

/**
 * Rewrites every INACTIVE page's `layoutItems` via `transform` (the active
 * page is the live `layoutItems`, rewritten by the caller).
 */
function rewritePageContents(
  pageContents: Record<number, ArtworkLayoutItem[]>,
  transform: (layoutItems: ArtworkLayoutItem[]) => ArtworkLayoutItem[],
): Record<number, ArtworkLayoutItem[]> {
  let changed = false;
  const next: Record<number, ArtworkLayoutItem[]> = {};
  for (const [pageId, layoutItems] of Object.entries(pageContents)) {
    const rewritten = transform(layoutItems);
    if (rewritten !== layoutItems) changed = true;
    next[Number(pageId)] = rewritten;
  }
  return changed ? next : pageContents;
}

const withLayerLists = (layoutItems: ArtworkLayoutItem[]) =>
  layoutItems.map((item) => (item.layers ? item : { ...item, layers: [] }));

const hasSameLayoutItems = (a: ArtworkEditorSnapshot, b: ArtworkEditorSnapshot) =>
  deepEqual(withLayerLists(a.layoutItems), withLayerLists(b.layoutItems));

function memoiseByInput(
  transform: (layoutItems: ArtworkLayoutItem[]) => ArtworkLayoutItem[],
): (layoutItems: ArtworkLayoutItem[]) => ArtworkLayoutItem[] {
  const results = new WeakMap<ArtworkLayoutItem[], ArtworkLayoutItem[]>();
  return (layoutItems) => {
    let next = results.get(layoutItems);
    if (!next) {
      next = transform(layoutItems);
      results.set(layoutItems, next);
    }
    return next;
  };
}

function rewriteLayoutHistory(
  state: ArtworkEditorState,
  transform: (layoutItems: ArtworkLayoutItem[]) => ArtworkLayoutItem[],
): Partial<ArtworkEditorState> | null {
  const rewriteSnapshot = (snapshot: ArtworkEditorSnapshot): ArtworkEditorSnapshot => {
    const layoutItems = transform(snapshot.layoutItems);
    if (layoutItems === snapshot.layoutItems) return snapshot;
    return { ...snapshot, layoutItems, ...layoutItemsToNodes(layoutItems) };
  };
  const rewriteNullable = (snapshot: ArtworkEditorSnapshot | null) =>
    snapshot ? rewriteSnapshot(snapshot) : snapshot;
  // Inactive pages' parked histories must be purged too (not reactive state).
  pageUndoHistoryRegistry.rewriteAll((history) => ({
    baseline: rewriteNullable(history.baseline),
    present: rewriteNullable(history.present),
    past: history.past.map(rewriteSnapshot),
    future: history.future.map(rewriteSnapshot),
  }));
  const layoutItems = transform(state.layoutItems);
  const pageContents = rewritePageContents(state.pageContents, transform);
  const baseline = state.baseline ? rewriteSnapshot(state.baseline) : state.baseline;
  const present = state.present ? rewriteSnapshot(state.present) : state.present;
  const past = state.past.map(rewriteSnapshot);
  const future = state.future.map(rewriteSnapshot);
  const historyChanged =
    baseline !== state.baseline ||
    present !== state.present ||
    past.some((snapshot, index) => snapshot !== state.past[index]) ||
    future.some((snapshot, index) => snapshot !== state.future[index]);
  if (layoutItems === state.layoutItems && pageContents === state.pageContents && !historyChanged) {
    return null;
  }
  return {
    ...(layoutItems !== state.layoutItems
      ? { layoutItems, ...layoutItemsToNodes(layoutItems) }
      : {}),
    ...(pageContents !== state.pageContents ? { pageContents } : {}),
    ...(historyChanged ? { baseline, present, past, future } : {}),
  };
}

export const useArtworkEditorStore = create<ArtworkEditorState>()(
  withUndoRedo<ArtworkEditorSnapshot, ArtworkEditorState>({
    limit: 100,
  })((set, get, undoApi) => ({
    layoutItems: INITIAL_LAYOUT_ITEMS,
    nodes: INITIAL_SCENEGRAPH.nodes,
    rootIds: INITIAL_SCENEGRAPH.rootIds,
    // No layout is selected on entry — the user must make the first click before
    // any layout gains the blue selection border. Keeps the Top Toolbar from
    // obscuring the canvas when the page first opens.
    activeLayoutId: '',
    selectedLayoutIds: [],
    persistedContentKey: null,
    setPersistedContentKey: (persistedContentKey) => set({ persistedContentKey }),
    hydrationEpoch: 0,
    hoveredLayerId: null,
    setHoveredLayerId: (hoveredLayerId) => set({ hoveredLayerId }),
    dropTargetLayerId: null,
    setDropTargetLayerId: (dropTargetLayerId) => set({ dropTargetLayerId }),
    marqueeHitLayerIds: EMPTY_MARQUEE_HIT_LAYER_IDS,
    setMarqueeHitLayerIds: (marqueeHitLayerIds) => set({ marqueeHitLayerIds }),
    activeTool: 'select',
    setOptimisticSelectedLayerId: (optimisticSelectedLayerId) => set({ optimisticSelectedLayerId }),
    layoutClipboard: null,
    propertyClipboard: null,
    textPanelDismissed: false,
    setTextPanelDismissed: (textPanelDismissed) => set({ textPanelDismissed }),

    // Camera / viewport state — not part of undo/redo snapshots.
    camera: { x: 0, y: 0, zoom: 1 },
    setCamera: (next) =>
      set((state) => ({
        camera: typeof next === 'function' ? next(state.camera) : next,
      })),
    isPanning: false,
    setIsPanning: (isPanning) => set({ isPanning }),
    isCameraAnimating: false,
    cameraAnimationStartZoom: 1,
    setIsCameraAnimating: (isCameraAnimating) =>
      set((state) => ({ isCameraAnimating, cameraAnimationStartZoom: state.camera.zoom })),
    buyerPreviewOrigin: null,
    setBuyerPreviewOrigin: (buyerPreviewOrigin) => set({ buyerPreviewOrigin }),

    propertyPanelActiveTab: null,
    setPropertyPanelActiveTab: (tab) => set({ propertyPanelActiveTab: tab }),

    sharedLayerPickLayoutId: null,
    enterSharedLayerPick: (layoutId) =>
      set({
        ...SELECTION_RESET,
        sharedLayerPickLayoutId: layoutId,
        activeLayoutId: layoutId,
        selectedLayoutIds: [layoutId],
      }),
    exitSharedLayerPick: (options) => {
      const layoutId = get().sharedLayerPickLayoutId;
      if (layoutId === null) return;
      if (options?.keepSelection) {
        set({ sharedLayerPickLayoutId: null });
        return;
      }
      set({ ...SELECTION_RESET, activeLayoutId: layoutId, selectedLayoutIds: [layoutId] });
    },

    ...undoApi,
    ...createArtworkCommonLayerSlice(set, get),
    ...createArtworkTextLayerSlice(set, get),
    ...createArtworkVectorLayerSlice(set),
    ...createArtworkPageSlice(set, get),

    addImageLayer: (layoutId, x, y, src, config, width, height, source) => {
      const { createDefaultImageLayer, addLayer } = get();
      const newLayer = {
        ...createDefaultImageLayer(x, y, 0, src, config, width, height),
        ...source,
      };
      return addLayer(layoutId, newLayer);
    },

    addVectorLayer: (layoutId, x, y, options) => {
      const newLayer = createDefaultArtworkVectorLayer({
        x,
        y,
        zCoordinate: 0,
        ...options,
      });
      return get().addLayer(layoutId, newLayer);
    },

    clearPatternImage: (imageSrc) => {
      const patch = rewriteLayoutHistory(get(), (layoutItems) =>
        clearPatternImageInLayoutItems(artworkLayerSet, layoutItems, imageSrc),
      );
      if (patch) set(patch);
    },

    resetFontFamily: (family) => {
      const patch = rewriteLayoutHistory(get(), (layoutItems) =>
        resetFontFamilyInLayoutItems(artworkLayerSet, layoutItems, family, {
          getDefaultWeight: getFontDefaultWeight,
          isWeightAvailable: isFontWeightAvailable,
        }),
      );
      if (patch) set(patch);
    },

    clearArtworkAsset: (artworkAssetId, reset) => {
      const patch = rewriteLayoutHistory(get(), (layoutItems) =>
        clearArtworkAssetInLayoutItems(artworkLayerSet, layoutItems, artworkAssetId, reset),
      );
      if (patch) set(patch);
    },

    discardLayer: (layoutId, layerId) => {
      get().removeLayer(layoutId, layerId);
      const patch = rewriteLayoutHistory(
        get(),
        memoiseByInput((layoutItems) =>
          findLayerInLayout(artworkLayerSet, layoutItems, layoutId, layerId)
            ? layoutItems.map((item) =>
                item.id === layoutId
                  ? {
                      ...item,
                      layers: removeSelectableLayerDeep(artworkLayerSet, item.layers, layerId),
                    }
                  : item,
              )
            : layoutItems,
        ),
      );
      if (patch) set(patch);
      pageUndoHistoryRegistry.rewriteAll((history) =>
        collapseEqualHistory(history, hasSameLayoutItems),
      );
      get().collapseHistory(hasSameLayoutItems);
    },

    applySourceSizes: (sizes) => {
      const patch = rewriteLayoutHistory(get(), (layoutItems) =>
        applySourceSizesToLayoutItems(layoutItems, sizes),
      );
      if (patch) set(patch);
    },

    updateLayerConfig: (layoutId, layerId, configPatch) => {
      const state = get();
      const sharedLayerId = resolveSharedLayerSyncId(
        artworkLayerSet,
        state.layoutItems,
        layoutId,
        layerId,
      );
      const patch = rewriteLayoutHistory(
        state,
        memoiseByInput((layoutItems) =>
          sharedLayerId
            ? patchSharedLayerConfigInLayoutItems(
                artworkLayerSet,
                layoutItems,
                layoutId,
                layerId,
                sharedLayerId,
                configPatch,
              )
            : patchLayerConfigInLayoutItems(
                artworkLayerSet,
                layoutItems,
                layoutId,
                layerId,
                configPatch,
              ),
        ),
      );
      if (!patch) return;
      set(patch);
      const { activePageId, markPageDirty } = get();
      if (activePageId !== null) markPageDirty(activePageId);
      if (!patch.pageContents) return;
      for (const [pageId, layoutItems] of Object.entries(patch.pageContents)) {
        if (layoutItems !== state.pageContents[Number(pageId)]) markPageDirty(Number(pageId));
      }
    },

    resetPersonalizeConfigs: () => {
      const patch = rewriteLayoutHistory(
        get(),
        memoiseByInput((layoutItems) =>
          resetPersonalizeConfigInLayoutItems(artworkLayerSet, layoutItems),
        ),
      );
      if (patch) set(patch);
    },

    commitCanvas: (options) => {
      const { layoutItems, activeLayoutId, primarySelectedLayerId } = get();
      const skipGroupIds = new Set<string>();
      if (primarySelectedLayerId) {
        const activeItem = layoutItems.find((item) => item.id === activeLayoutId);
        if (activeItem) {
          const selectable = (activeItem.layers ?? []).filter(isSelectableArtworkLayer);
          const context = findNodeContext(selectable, primarySelectedLayerId);
          for (const ancestor of context?.ancestors ?? []) skipGroupIds.add(ancestor.id);
        }
      }
      let framesChanged = false;
      const normalizedItems = layoutItems.map((item) => {
        if (item.id !== activeLayoutId) return item;
        const layers = normalizeArtworkGroupFrames(
          artworkTextWarps,
          editorTextMeasurements,
          item.layers,
          skipGroupIds,
        );
        if (layers === item.layers) return item;
        framesChanged = true;
        return { ...item, layers };
      });
      if (framesChanged) set({ layoutItems: normalizedItems });

      const s = get();
      const snap = snapFrom(s);
      if (s.present == null) undoApi.reset(snap);
      else if (options?.amend === true) undoApi.replacePresent(snap);
      else undoApi.commit(snap);
    },

    hydrate: (snapshot) => {
      // Support both legacy (layoutItems) and new (nodes/rootIds) snapshots
      let layoutItems: ArtworkLayoutItem[];
      let nodes: Record<string, SceneNode>;
      let rootIds: string[];
      const hasNodes = snapshot.nodes && snapshot.rootIds && Object.keys(snapshot.nodes).length > 0;
      if (hasNodes && snapshot.nodes && snapshot.rootIds) {
        nodes = snapshot.nodes;
        rootIds = snapshot.rootIds;
        // Derive layoutItems for consumers that still read layoutItems
        if (snapshot.layoutItems?.length) {
          layoutItems = snapshot.layoutItems;
        } else {
          layoutItems = nodesToLayoutItems(nodes, rootIds);
        }
      } else {
        layoutItems = snapshot.layoutItems;
        const derived = layoutItemsToNodes(layoutItems);
        nodes = derived.nodes;
        rootIds = derived.rootIds;
      }
      set({
        layoutItems,
        nodes,
        rootIds,
        activeLayoutId: snapshot.activeLayoutId,
        selectedLayoutIds: snapshot.selectedLayoutIds,
        ...SELECTION_RESET,
        hydrationEpoch: get().hydrationEpoch + 1,
      });
      undoApi.reset({ ...snapshot, layoutItems, nodes, rootIds });
    },

    setActiveTool: (activeTool) => set({ activeTool }),

    setActiveLayoutId: (activeLayoutId) =>
      set((state) => {
        // Prevent the virtual canvas layout from becoming the active board.
        const target = state.layoutItems.find((item) => item.id === activeLayoutId);
        if (target?.isCanvas) return {};
        return {
          activeLayoutId,
          selectedLayoutIds: [activeLayoutId],
          selectedLayers: [],
          primarySelectedLayerId: null,
          optimisticSelectedLayerId: null,
          multiSelectionBoxRotation: 0,
          textPanelDismissed: false,
          propertyPanelActiveTab: null,
        };
      }),

    setSelectedLayoutIds: (ids, activeLayoutId) => {
      const uniqueIds = [...new Set(ids)];
      set({
        selectedLayoutIds: uniqueIds,
        activeLayoutId: activeLayoutId ?? uniqueIds[0] ?? '',
        selectedLayers: [],
        primarySelectedLayerId: null,
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: false,
        propertyPanelActiveTab: null,
      });
    },

    clearSelection: () =>
      set({
        selectedLayoutIds: [],
        activeLayoutId: '',
        selectedLayers: [],
        primarySelectedLayerId: null,
        optimisticSelectedLayerId: null,
        multiSelectionBoxRotation: 0,
        textPanelDismissed: false,
        propertyPanelActiveTab: null,
      }),

    setLayoutBackground: (layoutId, patch) =>
      set((state) => ({
        layoutItems: state.layoutItems.map((item) =>
          item.id === layoutId ? { ...item, background: { ...item.background, ...patch } } : item,
        ),
      })),

    getLayoutBackground: (layoutId) =>
      get().layoutItems.find((item) => item.id === layoutId)?.background ??
      DEFAULT_LAYOUT_BACKGROUND,

    addLayout: (sourceLayoutId, direction = 'right') => {
      const { layoutItems, activeLayoutId } = get();
      // `null` = blocked by the layout cap (already toasted) — distinct from
      // `''` = placement failure so callers can pick the right message.
      if (!assertCanAddBoards(layoutItems, 1)) return null;

      const sourceId = sourceLayoutId ?? activeLayoutId;
      const sourceItem =
        layoutItems.find((item) => item.id === sourceId) ?? layoutItems[layoutItems.length - 1];
      if (!sourceItem) return '';

      let chosenDirection: ArtworkLayoutDirection = direction;
      const blocked = getBlockedDirections(sourceItem, layoutItems);
      if (blocked.has(chosenDirection)) {
        const fallback = DIRECTION_PRIORITY.find((d) => !blocked.has(d));
        if (!fallback) return '';
        chosenDirection = fallback;
      }

      const position = computeAdjacentPosition(sourceItem, chosenDirection);
      const nextNum = nextLayoutNumber(layoutItems);
      const fallbackName = `Layout #${nextNum}`;
      const newId = `layout-${nextNum}-${Date.now()}`;
      const nextItem: ArtworkLayoutItem = {
        id: newId,
        name: normalizeTitle(fallbackName, fallbackName),
        ...position,
        zCoordinate: getNextLayoutZIndex(layoutItems),
        background: { ...sourceItem.background },
        hidden: false,
        locked: false,
        layers: sourceItem.layers
          ? cloneLayersWithNewIds(artworkLayerSet, sourceItem.layers)
          : sourceItem.layers,
      };
      set({
        layoutItems: [...layoutItems, nextItem],
        activeLayoutId: newId,
        selectedLayoutIds: [newId],
        selectedLayers: [],
        primarySelectedLayerId: null,
        optimisticSelectedLayerId: null,
      });
      return newId;
    },

    duplicateLayouts: (ids) => {
      const { layoutItems } = get();
      const sourceIds = [...new Set(ids)].filter(
        (id) => !layoutItems.find((item) => item.id === id)?.isCanvas,
      );
      if (sourceIds.length === 0) return [];
      if (!assertCanAddBoards(layoutItems, sourceIds.length)) return [];

      const sourceItems = layoutItems
        .filter((item) => sourceIds.includes(item.id))
        .sort((a, b) => a.zCoordinate - b.zCoordinate);
      if (sourceItems.length === 0) return [];

      const takenNames = new Set(layoutItems.map((item) => item.name));
      const occupiedRects: Rect[] = layoutItems.map((item) => ({
        xCoordinate: item.xCoordinate,
        yCoordinate: item.yCoordinate,
        width: item.width,
        height: item.height,
      }));

      const { dx, dy } = findFreeClusterOffset(sourceItems, occupiedRects);

      const duplicatedItems: ArtworkLayoutItem[] = [];
      const duplicatedIds: string[] = [];

      for (const source of sourceItems) {
        const newId = `layout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const newName = buildDuplicateName(source.name, takenNames);
        const duplicated: ArtworkLayoutItem = {
          ...source,
          id: newId,
          name: newName,
          xCoordinate: source.xCoordinate + dx,
          yCoordinate: source.yCoordinate + dy,
          zCoordinate: getNextLayoutZIndex([...layoutItems, ...duplicatedItems]),
          // Deep-copy layers so editing the clone never mutates the source
          // (matches duplicateLayer's structuredClone semantics).
          layers: source.layers
            ? cloneLayersWithNewIds(artworkLayerSet, source.layers)
            : source.layers,
        };

        duplicatedItems.push(duplicated);
        duplicatedIds.push(newId);
        occupiedRects.push({
          xCoordinate: duplicated.xCoordinate,
          yCoordinate: duplicated.yCoordinate,
          width: duplicated.width,
          height: duplicated.height,
        });
      }

      const nextLayoutItems = [...layoutItems, ...duplicatedItems];
      const nextActiveId = duplicatedIds[duplicatedIds.length - 1] ?? '';

      set({
        layoutItems: nextLayoutItems,
        selectedLayoutIds: duplicatedIds,
        activeLayoutId: nextActiveId,
        selectedLayers: [],
        primarySelectedLayerId: null,
        optimisticSelectedLayerId: null,
      });

      return duplicatedIds;
    },

    arrangeLayouts: (ids, mode) => {
      const { layoutItems } = get();
      const selectedIds = new Set(ids);
      const selectedItems = layoutItems.filter(
        (item) => selectedIds.has(item.id) && !item.isCanvas,
      );
      if (selectedItems.length < 2) return;

      const nextPositions =
        mode === 'horizontal'
          ? arrangeHorizontally(selectedItems)
          : mode === 'vertical'
            ? arrangeVertically(selectedItems)
            : arrangeAsGrid(selectedItems);

      set({
        layoutItems: layoutItems.map((item) => {
          const nextPosition = nextPositions.get(item.id);
          return nextPosition ? { ...item, ...nextPosition } : item;
        }),
      });
    },

    renameLayout: (id, name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const { layoutItems } = get();
      const nextItems = layoutItems.map((item) =>
        item.id === id ? { ...item, name: trimmed } : item,
      );
      set({ layoutItems: nextItems });
    },

    renameLayer: (layoutId, layerId, name) => {
      const { layoutItems } = get();
      const board = layoutItems.find((item) => item.id === layoutId);
      if (isMaskBaseLayerId(layerId, board?.layers)) return;
      const renameDeep = (layers: ArtworkPersistedLayer[]): ArtworkPersistedLayer[] | null => {
        let changed = false;
        const next = layers.map((layer) => {
          if ('id' in layer && String((layer as { id?: unknown }).id) === layerId) {
            const userName = name.trim();
            if (!userName || hasLayerName(layer, userName)) return layer;
            changed = true;
            return { ...layer, ...layerNamePatch(layer, userName) } as typeof layer;
          }
          if (isArtworkObjectLayer(layer as { type?: string }) && 'layers' in layer) {
            const childLayers = (layer as unknown as { layers: ArtworkPersistedLayer[] }).layers;
            const updated = renameDeep(childLayers);
            if (updated) {
              changed = true;
              return { ...layer, layers: updated } as ArtworkPersistedLayer;
            }
          }
          return layer;
        });
        return changed ? next : null;
      };
      const updated = renameDeep(board?.layers ?? []);
      if (!updated) return;
      set({
        layoutItems: layoutItems.map((item) =>
          item.id === layoutId ? { ...item, layers: updated } : item,
        ),
      });
    },

    moveLayout: (id, xCoordinate, yCoordinate) =>
      set((state) => {
        const target = state.layoutItems.find((item) => item.id === id);
        if (!target || target.isCanvas) return {};

        const nextZIndex = getNextLayoutZIndex(state.layoutItems);

        return {
          layoutItems: state.layoutItems.map((item) =>
            item.id === id ? { ...item, xCoordinate, yCoordinate, zCoordinate: nextZIndex } : item,
          ),
        };
      }),

    moveLayouts: (ids, anchorId, xCoordinate, yCoordinate) =>
      set((state) => {
        const selectedIds = new Set(ids);
        const anchor = state.layoutItems.find((item) => item.id === anchorId);
        if (!anchor || !selectedIds.has(anchorId) || anchor.isCanvas) return {};

        const selectedItems = state.layoutItems.filter(
          (item) => selectedIds.has(item.id) && !item.isCanvas,
        );
        if (selectedItems.length <= 1) return {};

        const unselectedItems = state.layoutItems.filter((item) => !selectedIds.has(item.id));
        const dx = xCoordinate - anchor.xCoordinate;
        const dy = yCoordinate - anchor.yCoordinate;
        const baseZIndex = unselectedItems.reduce(
          (max, item) => Math.max(max, item.zCoordinate ?? 0),
          0,
        );
        const nextZIndexById = new Map(
          [...selectedItems]
            .sort((a, b) => a.zCoordinate - b.zCoordinate)
            .map((item, index) => [item.id, baseZIndex + index + 1]),
        );

        return {
          layoutItems: state.layoutItems.map((item) =>
            selectedIds.has(item.id)
              ? {
                  ...item,
                  xCoordinate: item.xCoordinate + dx,
                  yCoordinate: item.yCoordinate + dy,
                  zCoordinate: nextZIndexById.get(item.id) ?? item.zCoordinate,
                }
              : item,
          ),
        };
      }),

    deleteLayout: (id: string) => get().deleteLayouts([id]),

    copyLayouts: (ids) => {
      const { layoutItems } = get();
      const snapshots = layoutItems.filter((item) => ids.includes(item.id));
      if (snapshots.length === 0) return;
      // Single-clipboard semantics: copying layouts invalidates the layer clipboard
      // so Cmd+V routes to the most recent copy operation.
      set({ layoutClipboard: { snapshots }, layerClipboard: null });
      clearSystemClipboard();
    },

    pasteLayouts: () => {
      const { layoutClipboard, layoutItems } = get();
      if (!layoutClipboard || layoutClipboard.snapshots.length === 0) return [];
      if (!assertMatchesPageSize(layoutItems, layoutClipboard.snapshots)) return [];
      if (!assertCanAddBoards(layoutItems, layoutClipboard.snapshots.length)) return [];

      const sourceItems = layoutClipboard.snapshots;
      const takenNames = new Set(layoutItems.map((item) => item.name));
      const occupiedRects: Rect[] = layoutItems.map((r) => ({
        xCoordinate: r.xCoordinate,
        yCoordinate: r.yCoordinate,
        width: r.width,
        height: r.height,
      }));
      const { dx, dy } = findFreeClusterOffset(sourceItems, occupiedRects);

      const pastedItems: ArtworkLayoutItem[] = [];
      const pastedIds: string[] = [];

      for (const source of sourceItems) {
        const newId = `layout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const newName = buildDuplicateName(source.name, takenNames);
        const pasted: ArtworkLayoutItem = {
          ...source,
          id: newId,
          name: newName,
          xCoordinate: source.xCoordinate + dx,
          yCoordinate: source.yCoordinate + dy,
          zCoordinate: getNextLayoutZIndex([...layoutItems, ...pastedItems]),
          // Deep-copy layers so the pasted board owns independent layer objects.
          layers: source.layers
            ? cloneLayersWithNewIds(artworkLayerSet, source.layers)
            : source.layers,
        };
        pastedItems.push(pasted);
        pastedIds.push(newId);
        occupiedRects.push({
          xCoordinate: pasted.xCoordinate,
          yCoordinate: pasted.yCoordinate,
          width: pasted.width,
          height: pasted.height,
        });
      }

      const nextActive = pastedIds[pastedIds.length - 1] ?? '';
      set({
        layoutItems: [...layoutItems, ...pastedItems],
        selectedLayoutIds: pastedIds,
        activeLayoutId: nextActive,
        selectedLayers: [],
        primarySelectedLayerId: null,
      });
      return pastedIds;
    },

    copyLayoutProperties: (id) => {
      const { layoutItems } = get();
      const target = layoutItems.find((item) => item.id === id);
      if (!target) return;
      // Snapshot layer bằng deep clone để clipboard độc lập với layout nguồn;
      // paste sẽ clone id mới từng lần nên dán sang nhiều board không trùng id.
      set({
        propertyClipboard: {
          width: target.width,
          height: target.height,
          background: structuredClone(target.background),
          hidden: target.hidden,
          locked: target.locked,
          layers: (target.layers ?? []).map((layer) => structuredClone(layer)),
          offsetX: 0,
          offsetY: 0,
        },
      });
    },

    pasteLayoutProperties: (ids) => {
      const { propertyClipboard, layoutItems, camera } = get();
      if (!propertyClipboard || ids.length === 0) return;

      const step = resolveLayerStackOffset(camera.zoom);
      const offsetX = propertyClipboard.offsetX + step;
      const offsetY = propertyClipboard.offsetY + step;
      // Dịch layer ở TOP-LEVEL (con của group giữ tọa độ local) — giống duplicate.
      const shiftTopLevel = (layers: ArtworkPersistedLayer[]) =>
        layers.map((layer) =>
          'xCoordinate' in layer && 'yCoordinate' in layer
            ? {
                ...layer,
                xCoordinate: layer.xCoordinate + offsetX,
                yCoordinate: layer.yCoordinate + offsetY,
              }
            : layer,
        );

      set({
        layoutItems: layoutItems.map((item) => {
          if (!ids.includes(item.id)) return item;
          // Clone id mới TRONG map — mỗi layout đích nhận bộ layer độc lập.
          const clonedLayers =
            cloneLayersWithNewIds(artworkLayerSet, propertyClipboard.layers) ?? [];
          return {
            ...item,
            width: propertyClipboard.width,
            height: propertyClipboard.height,
            // Tên là định danh của layout đích, không phải property — giữ nguyên.
            background: structuredClone(propertyClipboard.background),
            hidden: propertyClipboard.hidden,
            locked: propertyClipboard.locked,
            // Thêm vào cuối stack — giữ nguyên layer cũ của layout đích.
            layers: [...(item.layers ?? []), ...shiftTopLevel(clonedLayers)],
          };
        }),
        propertyClipboard: { ...propertyClipboard, offsetX, offsetY },
      });
    },

    toggleLayoutsHidden: (ids) => {
      if (ids.length === 0) return;
      const { layoutItems, selectedLayers } = get();
      // A persisted virtual canvas carries a server-numeric id, so guard by
      // the isCanvas flag rather than comparing against CANVAS_LAYOUT_ID.
      const canvasIds = new Set(
        layoutItems.filter((item) => isCanvasLayout(item)).map((item) => item.id),
      );
      const effectiveIds = ids.filter((id) => !canvasIds.has(id));
      if (effectiveIds.length === 0) return;
      const selected = layoutItems.filter((item) => effectiveIds.includes(item.id));
      const hiddenCount = selected.filter((item) => item.hidden).length;
      const nextHidden = hiddenCount < effectiveIds.length / 2;
      // US-12D EC-07 (layout-level): hiding a layout hides its whole subtree —
      // a selected layer inside a newly-hidden layout must deselect.
      let shouldDeselectLayers = false;
      if (nextHidden && selectedLayers.length > 0) {
        const selectedIds = new Set(selectedLayers.map((sl) => String(sl.id)));
        for (const item of selected) {
          if (item.hidden) continue;
          if (collectNestedLayerIds(item.layers ?? []).some((id) => selectedIds.has(id))) {
            shouldDeselectLayers = true;
            break;
          }
        }
      }
      set({
        layoutItems: layoutItems.map((item) =>
          effectiveIds.includes(item.id) ? { ...item, hidden: nextHidden } : item,
        ),
        ...(shouldDeselectLayers ? LAYER_DESELECT_PATCH : {}),
      });
    },

    toggleLayoutsLocked: (ids) => {
      if (ids.length === 0) return;
      const { layoutItems } = get();
      // See toggleLayoutsHidden — guard canvas layouts by flag, not by id.
      const canvasIds = new Set(
        layoutItems.filter((item) => isCanvasLayout(item)).map((item) => item.id),
      );
      const effectiveIds = ids.filter((id) => !canvasIds.has(id));
      if (effectiveIds.length === 0) return;
      const selected = layoutItems.filter((item) => effectiveIds.includes(item.id));
      const lockedCount = selected.filter((item) => item.locked).length;
      const nextLocked = lockedCount < effectiveIds.length / 2;
      set({
        layoutItems: layoutItems.map((item) =>
          effectiveIds.includes(item.id) ? { ...item, locked: nextLocked } : item,
        ),
      });
    },

    toggleLayerLocked: (layoutId, layerId) => {
      const { layoutItems } = get();
      const toggleDeep = (layers: ArtworkPersistedLayer[]): ArtworkPersistedLayer[] | null => {
        let changed = false;
        const next = layers.map((layer) => {
          const id = 'id' in layer ? String((layer as { id?: unknown }).id ?? '') : '';
          if (id === layerId) {
            changed = true;
            const wasLocked =
              'locked' in layer ? Boolean((layer as { locked?: unknown }).locked) : false;
            return { ...layer, locked: !wasLocked } as ArtworkPersistedLayer;
          }
          if (isArtworkObjectLayer(layer as { type?: string }) && 'layers' in layer) {
            const childLayers = (layer as unknown as { layers: ArtworkPersistedLayer[] }).layers;
            const updated = toggleDeep(childLayers);
            if (updated) {
              changed = true;
              return { ...layer, layers: updated } as ArtworkPersistedLayer;
            }
          }
          return layer;
        });
        return changed ? next : null;
      };
      set({
        layoutItems: layoutItems.map((item) => {
          if (item.id !== layoutId) return item;
          const updated = toggleDeep(item.layers ?? []);
          return updated ? { ...item, layers: updated } : item;
        }),
      });
    },

    setLayersShared: (layoutId, layerIds, shared) => {
      const { layoutItems } = get();
      const next = setLayersSharedInLayoutItems(
        artworkLayerSet,
        shared ? dropDetachedSharedLayerIds(layoutItems, layoutId, layerIds) : layoutItems,
        layoutId,
        layerIds,
        shared,
      );
      if (next === layoutItems) return;
      set({ layoutItems: next });
      get().commitCanvas();
    },

    toggleLayerHidden: (layoutId, layerId) => {
      const { layoutItems, selectedLayers } = get();
      // US-12D EC-07: hiding a parent hides the whole subtree — a selected strict
      // descendant must deselect (canvas deselect + context bar hidden). Hiding the
      // selected layer itself keeps the selection (hidden stays selectable from panel).
      let shouldDeselect = false;
      const owner = layoutItems.find((item) => item.id === layoutId);
      const target = owner ? findPersistedLayerDeep(owner.layers ?? [], layerId) : null;
      if (target) {
        const wasHidden = isNodeHidden(target);
        if (!wasHidden) {
          const descendantIds = new Set(
            isArtworkObjectLayer(target as { type?: string }) && 'layers' in target
              ? collectNestedLayerIds(
                  (target as unknown as { layers: ArtworkPersistedLayer[] }).layers,
                )
              : [],
          );
          shouldDeselect = selectedLayers.some((sl) => descendantIds.has(String(sl.id)));
        }
      }
      const toggleDeep = (layers: ArtworkPersistedLayer[]): ArtworkPersistedLayer[] | null => {
        let changed = false;
        const next = layers.map((layer) => {
          const id = 'id' in layer ? String((layer as { id?: unknown }).id ?? '') : '';
          if (id === layerId) {
            changed = true;
            const wasHidden = isNodeHidden(layer);
            return { ...layer, hidden: !wasHidden } as ArtworkPersistedLayer;
          }
          if (isArtworkObjectLayer(layer as { type?: string }) && 'layers' in layer) {
            const childLayers = (layer as unknown as { layers: ArtworkPersistedLayer[] }).layers;
            const updated = toggleDeep(childLayers);
            if (updated) {
              changed = true;
              return { ...layer, layers: updated } as ArtworkPersistedLayer;
            }
          }
          return layer;
        });
        return changed ? next : null;
      };
      set({
        layoutItems: layoutItems.map((item) => {
          if (item.id !== layoutId) return item;
          const updated = toggleDeep(item.layers ?? []);
          return updated ? { ...item, layers: updated } : item;
        }),
        ...(shouldDeselect ? LAYER_DESELECT_PATCH : {}),
      });
    },

    // Size is per page: resize affects ONLY the active page's boards.
    resizeArtworkCanvas: (width, height) => {
      if (!Number.isFinite(width) || !Number.isFinite(height)) return;
      const { layoutItems } = get();
      const w = Math.max(1, Math.round(width));
      const h = Math.max(1, Math.round(height));
      const boardsNeedUpdate = layoutItems.some(
        (item) => !item.isCanvas && (item.width !== w || item.height !== h),
      );
      // No-op when the rounded size is unchanged: skip `set` so downstream
      // memos (safe layouts, zoom-to-fit identity) and the auto-commit
      // subscription do not churn on identical values.
      if (!boardsNeedUpdate) return;
      set({
        layoutItems: layoutItems.map((item) =>
          item.isCanvas ? item : { ...item, width: w, height: h },
        ),
      });
    },

    deleteLayouts: (ids: string[]) => {
      const { layoutItems, activeLayoutId, selectedLayoutIds } = get();
      const nonCanvasLayouts = layoutItems.filter((item) => !item.isCanvas);
      if (nonCanvasLayouts.length <= 1) return null;

      const existingIds = new Set(layoutItems.map((item) => item.id));
      const requestedIds = [...new Set(ids)].filter(
        (id) => existingIds.has(id) && id !== CANVAS_LAYOUT_ID,
      );
      if (requestedIds.length === 0) return null;

      const effectiveIds =
        requestedIds.length >= nonCanvasLayouts.length
          ? requestedIds.filter((id) => id !== nonCanvasLayouts[0]?.id)
          : requestedIds;
      if (effectiveIds.length === 0) return null;

      const deletedIds = new Set(effectiveIds);
      const nextItems = layoutItems.filter((item) => !deletedIds.has(item.id));
      const nextActive = getNextActiveLayoutId(layoutItems, nextItems, deletedIds, activeLayoutId);
      const nextSelected = selectedLayoutIds.filter((selectedId) => !deletedIds.has(selectedId));

      set({
        layoutItems: nextItems,
        activeLayoutId: nextActive,
        selectedLayoutIds: nextSelected.length ? nextSelected : nextActive ? [nextActive] : [],
        selectedLayers: [],
        primarySelectedLayerId: null,
        optimisticSelectedLayerId: null,
      });
      return nextActive || null;
    },
  })),
);

// Guard flag prevents subscription from re-committing while applying undo/redo
let _isApplyingUndoRedo = false;
let _isSyncingNodes = false;

// Auto-commit: debounced 100ms to coalesce rapid changes into one history entry
let _commitTimer: ReturnType<typeof setTimeout> | null = null;

useArtworkEditorStore.subscribe((next, prev) => {
  if (_isApplyingUndoRedo) return;
  // Selection-only, clipboard-only and page-op changes never create undo/redo entries.
  if (next.layoutItems === prev.layoutItems) return;
  // A page switch swaps `layoutItems` together with `activePageId` and installs
  // that page's own history — arming a commit here would turn a later
  // render-derived correction (text re-measure) into a real edit of that page.
  if (next.activePageId !== prev.activePageId) return;
  // Per-tick gesture writes must not trigger commitCanvas (normalize would rebase nested
  // coordinates mid-gesture); the gesture's end handler commits explicitly.
  if (canvasGestureState.active || isAutoCommitHeld()) return;
  if (_commitTimer) clearTimeout(_commitTimer);
  _commitTimer = setTimeout(() => {
    _commitTimer = null;
    if (canvasGestureState.active || isAutoCommitHeld()) return;
    useArtworkEditorStore.getState().commitCanvas();
  }, 100);
});

// Keep scenegraph nodes in sync with layoutItems (derived for agent). Runs synchronously
// so any consumer reading nodes after a layout mutation sees consistent state.
useArtworkEditorStore.subscribe((next, prev) => {
  if (_isApplyingUndoRedo || _isSyncingNodes) return;
  if (next.layoutItems === prev.layoutItems) return;
  _isSyncingNodes = true;
  const derived = layoutItemsToNodes(next.layoutItems);
  // Only update if actually changed to avoid noisy renders
  const needsUpdate =
    derived.rootIds.length !== next.rootIds.length ||
    derived.rootIds.some((id, i) => id !== next.rootIds[i]) ||
    Object.keys(derived.nodes).length !== Object.keys(next.nodes).length;
  if (needsUpdate) {
    useArtworkEditorStore.setState({
      nodes: derived.nodes,
      rootIds: derived.rootIds,
    });
  }
  _isSyncingNodes = false;
});

/**
 * Applies a restored undo/redo snapshot to the active page. Shared by
 * `undo`/`redo` below. Every page has its own history, so a snapshot always
 * belongs to the active page.
 */
function applySnapshot(snap: ArtworkEditorSnapshot): void {
  const hasNodes = snap.nodes && snap.rootIds;
  const derived = hasNodes
    ? {
        nodes: snap.nodes as Record<string, SceneNode>,
        rootIds: snap.rootIds as string[],
      }
    : layoutItemsToNodes(snap.layoutItems);
  // Undo/redo keeps the layers the user has selected while they still exist (the panel stays
  // on them); otherwise it falls back to the layout selection recorded in the snapshot.
  const kept = selectionAfterRestore(useArtworkEditorStore.getState(), snap.layoutItems);
  useArtworkEditorStore.setState({
    layoutItems: snap.layoutItems,
    nodes: derived.nodes,
    rootIds: derived.rootIds,
    ...(kept
      ? {
          ...kept,
          optimisticSelectedLayerId: null,
          hoveredLayerId: null,
          multiSelectionBoxRotation: 0,
        }
      : {
          activeLayoutId: snap.activeLayoutId,
          selectedLayoutIds: snap.selectedLayoutIds,
          ...SELECTION_RESET,
        }),
  });
  markActivePageDirty();
}

/** Content of the active page changed (commit / undo / redo) → it must be saved. */
function markActivePageDirty(): void {
  const { activePageId, markPageDirty } = useArtworkEditorStore.getState();
  if (activePageId !== null) markPageDirty(activePageId);
}

// Patch undo/redo to apply snapshots to domain state, with guard to suppress auto-commit
const _origUndo = useArtworkEditorStore.getState().undo;
const _origRedo = useArtworkEditorStore.getState().redo;

// Patch hydrate to apply the loaded snapshot without the debounced subscription
// pushing it onto the undo stack. The guard is checked synchronously while `set`
// notifies subscribers, so no commit timer is scheduled for the hydrated state.
const _origHydrate = useArtworkEditorStore.getState().hydrate;

// An explicit commit already records everything the pending debounced commit
// would; dropping the timer leaves "no timer ⇒ present is up to date", which
// `applyLayoutCorrection` relies on.
const _origCommitCanvas = useArtworkEditorStore.getState().commitCanvas;

useArtworkEditorStore.setState({
  commitCanvas: (options) => {
    const presentBefore = useArtworkEditorStore.getState().present;
    _origCommitCanvas(options);
    // A recorded (non-amend) entry means the user changed the page's content.
    // Amends are render-derived corrections (e.g. text re-measure on load).
    if (
      options?.amend !== true &&
      presentBefore !== null &&
      useArtworkEditorStore.getState().present !== presentBefore
    ) {
      markActivePageDirty();
    }
    if (_commitTimer) {
      clearTimeout(_commitTimer);
      _commitTimer = null;
    }
  },
} as Partial<ArtworkEditorState>);

/**
 * Applies a correction the canvas derives from what it rendered (e.g. text
 * height re-measured after mount) without making it its own undo step. When
 * the store matches the current history entry it amends that entry: otherwise
 * undoing to a pre-measure snapshot re-measures, auto-commits a new entry and
 * wipes redo, so the step can never be undone. With an edit still pending the
 * correction joins that edit's debounced commit.
 * `markDirty`: the correction is document data that must reach the next save (e.g. a frozen
 * Word Cloud snapshot), so a change marks the page dirty, unlike a re-measure.
 */
export function applyLayoutCorrection(mutate: () => void, options?: { markDirty?: boolean }): void {
  const before = useArtworkEditorStore.getState();
  const isSettled = _commitTimer === null && before.present?.layoutItems === before.layoutItems;
  mutate();
  if (options?.markDirty && useArtworkEditorStore.getState().layoutItems !== before.layoutItems) {
    markActivePageDirty();
  }
  if (!isSettled) return;
  useArtworkEditorStore.getState().commitCanvas({ amend: true });
}

/** A layer kind (its layer UI's panel), the mask group panel or the multi-selection panel. */
export type ArtworkPropertyPanelKind = keyof ArtworkLayerKindMap | 'mask' | 'multi';

function getPropertyLayerKind(layer: ArtworkPersistedLayer): keyof ArtworkLayerKindMap | null {
  return isSelectableArtworkLayer(layer)
    ? (getArtworkLayerKind(layer) as keyof ArtworkLayerKindMap)
    : null;
}

function resolveSelectedPropertyLayers(state: ArtworkEditorState): SelectableArtworkLayer[] {
  const selectedIds = state.selectedLayers.map((layer) => layer.id);
  const resolved: SelectableArtworkLayer[] = [];

  for (const layout of state.layoutItems) {
    const selectableLayers = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    for (const id of selectedIds) {
      const context = findNodeContext(selectableLayers, id);
      if (!context) continue;
      if (isArtworkObjectLayer(context.layer)) {
        resolved.push(...flattenLeaves(context.layer.layers));
      } else {
        resolved.push(context.layer);
      }
    }
  }

  return resolved;
}

function getSelectedPropertyLayerKinds(state: ArtworkEditorState): Set<keyof ArtworkLayerKindMap> {
  const kinds = new Set<keyof ArtworkLayerKindMap>();
  for (const layer of resolveSelectedPropertyLayers(state)) {
    const kind = getPropertyLayerKind(layer);
    if (kind) kinds.add(kind);
  }
  return kinds;
}

function countSelectedPropertyLayers(state: ArtworkEditorState): number {
  return resolveSelectedPropertyLayers(state).length;
}

export function selectActivePropertyPanel(
  state: ArtworkEditorState,
): ArtworkPropertyPanelKind | null {
  const { activeLayoutId, selectedLayers } = state;
  if (!activeLayoutId || selectedLayers.length === 0) return null;

  // US-12C: locked layer select from panel → row selected only, no navigate, no context bar.
  // Only the layer's own `locked` suppresses the panel (R-L16: parent lock does not
  // block child actions, so a child of a locked group still shows its panel).
  const primaryId = state.primarySelectedLayerId;
  if (primaryId) {
    for (const layout of state.layoutItems) {
      const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectable, primaryId);
      if (context) {
        if ((context.layer as { locked?: unknown }).locked) return null;
        break;
      }
    }
  }

  // US-12H Frame 3: select row header Mask group → panel riêng (banner + Release Mask).
  // Phải check TRƯỚC khi flatten children (mask group là container, không phải single layer).
  if (primaryId) {
    for (const layout of state.layoutItems) {
      const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
      const context = findNodeContext(selectable, primaryId);
      if (context && isLayerMaskGroup(context.layer)) return 'mask';
    }
  }

  const kinds = getSelectedPropertyLayerKinds(state);
  if (kinds.size === 0) return null;

  const leaves = resolveSelectedPropertyLayers(state);
  if (calendarLinkOf(leaves, state.selectedLayers.length === 1)) {
    return state.textPanelDismissed ? null : 'calendar';
  }

  const propertyLayerCount = [...kinds].length === 1 ? countSelectedPropertyLayers(state) : 2;

  // One kind from here on (several kinds returned 'multi'): its layer UI's panel.
  const [kind] = kinds;
  if (propertyLayerCount > 1) {
    return kinds.size > 1 ? 'multi' : kind;
  }

  if (!state.primarySelectedLayerId) return null;
  if (kind === 'text' || kind === 'starmap' || kind === 'calendar' || kind === 'moonphase') {
    return state.textPanelDismissed ? null : kind;
  }
  return kind;
}

export function selectPrimarySelectedLayerId(state: ArtworkEditorState): string | null {
  return state.primarySelectedLayerId;
}

export function selectSelectedLayerIds(state: ArtworkEditorState): string[] {
  return state.selectedLayers.map((layer) => layer.id);
}

/** Find a layer by ID (deep, incl. nested group children) and return its locked state. */
export function selectLayerLocked(state: ArtworkEditorState, layerId: string | null): boolean {
  if (!layerId) return false;
  for (const layout of state.layoutItems) {
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    const context = findNodeContext(selectable, layerId);
    if (context) return isNodeLocked(context.layer);
    for (const l of layout.layers ?? []) {
      if ('id' in l && String(l.id) === layerId) return isNodeLocked(l);
    }
  }
  return false;
}

/** Find a layer by ID (deep, incl. nested group children) and return its hidden state. */
export function selectLayerHidden(state: ArtworkEditorState, layerId: string | null): boolean {
  if (!layerId) return false;
  for (const layout of state.layoutItems) {
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    const context = findNodeContext(selectable, layerId);
    if (context) return isNodeHidden(context.layer);
    for (const l of layout.layers ?? []) {
      if ('id' in l && String(l.id) === layerId) return isNodeHidden(l);
    }
  }
  return false;
}

export function selectSelectionCommonKind(state: ArtworkEditorState): ArtworkLayerKind | null {
  const kinds = new Set(state.selectedLayers.map((layer) => layer.mode));
  return kinds.size === 1 ? [...kinds][0] : null;
}

export const useArtworkEditorState = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      layoutItems: s.layoutItems,
      activeLayoutId: s.activeLayoutId,
      selectedLayoutIds: s.selectedLayoutIds,
      selectedLayers: s.selectedLayers,
      primarySelectedLayerId: s.primarySelectedLayerId,
      activeTool: s.activeTool,
      canUndo: s.canUndo,
      canRedo: s.canRedo,
      canPasteLayout: s.layoutClipboard !== null,
      canPasteLayer: s.layerClipboard !== null,
      canPasteProperties: s.propertyClipboard !== null,
    })),
  );

// Subscribe to layoutItems separately; panels/toolbars that don't need the full layout
// tree avoid re-rendering when commitCanvas rewrites layoutItems.
export const useArtworkLayoutItems = () => useArtworkEditorStore((s) => s.layoutItems);

/**
 * Camera zoom that holds still while a programmatic camera animation runs and
 * catches up once when it ends. Canvas content re-renders (and re-bakes its
 * display cache) on zoom, so it subscribes here instead of `camera.zoom`; the
 * stage and chrome transforms follow the live camera imperatively.
 */
export function selectSettledCameraZoom(state: ArtworkEditorState): number {
  return state.isCameraAnimating ? state.cameraAnimationStartZoom : state.camera.zoom;
}

export const useSettledCameraZoom = (): number => useArtworkEditorStore(selectSettledCameraZoom);

export const useArtworkScenegraph = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      nodes: s.nodes,
      rootIds: s.rootIds,
    })),
  );

export const useArtworkScenegraphNodes = () => useArtworkEditorStore((s) => s.nodes);

// Split selectors — subscribe to only what each consumer group needs, so undo/clipboard
// changes don't re-render the entire view tree.
export const useArtworkEditorLayoutState = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      activeLayoutId: s.activeLayoutId,
      selectedLayoutIds: s.selectedLayoutIds,
      selectedLayers: s.selectedLayers,
      primarySelectedLayerId: s.primarySelectedLayerId,
      hoveredLayerId: s.hoveredLayerId,
      activeTool: s.activeTool,
    })),
  );

export const useArtworkEditorUndoState = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      canUndo: s.canUndo,
      canRedo: s.canRedo,
    })),
  );

export const useArtworkEditorClipboardState = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      canPasteLayout: s.layoutClipboard !== null,
      canPasteLayer: s.layerClipboard !== null,
      canPasteProperties: s.propertyClipboard !== null,
    })),
  );

export const useArtworkEditorActions = () =>
  useArtworkEditorStore(
    useShallow((s) => ({
      setActiveTool: s.setActiveTool,
      setActiveLayoutId: s.setActiveLayoutId,
      setSelectedLayoutIds: s.setSelectedLayoutIds,
      setTextPanelDismissed: s.setTextPanelDismissed,
      selectLayer: s.selectLayer,
      appendLayerSelection: s.appendLayerSelection,
      setLayerSelection: s.setLayerSelection,
      clearSelection: s.clearSelection,
      setOptimisticSelectedLayerId: s.setOptimisticSelectedLayerId,
      setHoveredLayerId: s.setHoveredLayerId,
      setLayoutBackground: s.setLayoutBackground,
      getLayoutBackground: s.getLayoutBackground,
      duplicateLayouts: s.duplicateLayouts,
      arrangeLayouts: s.arrangeLayouts,
      deleteLayouts: s.deleteLayouts,
      addImageLayer: s.addImageLayer,
      addVectorLayer: s.addVectorLayer,
      addTextLayer: s.addTextLayer,
      addLayer: s.addLayer,
      updateLayer: s.updateLayer,
      removeLayer: s.removeLayer,
      placeObjectLayers: s.placeObjectLayers,
      convertLayersToObject: s.convertLayersToObject,
      ungroupObjectLayer: s.ungroupObjectLayer,
      releaseMask: s.releaseMask,
      reorderLayer: s.reorderLayer,
      reorderLayerToIndex: s.reorderLayerToIndex,
      moveLayerToGroup: s.moveLayerToGroup,
      moveLayerToRoot: s.moveLayerToRoot,
      moveLayerAcrossLayouts: s.moveLayerAcrossLayouts,
      copyLayer: s.copyLayer,
      pasteLayer: s.pasteLayer,
      duplicateLayer: s.duplicateLayer,
      moveLayer: s.moveLayer,
      moveLayers: s.moveLayers,
      moveLayerToLayout: s.moveLayerToLayout,
      updateLayerBounds: s.updateLayerBounds,
      updateLayerTransform: s.updateLayerTransform,
      updateTextContent: s.updateTextContent,
      updateTextFont: s.updateTextFont,
      updateTextLayout: s.updateTextLayout,
      updateTextBounds: s.updateTextBounds,
      updateTextFill: s.updateTextFill,
      updateTextStroke: s.updateTextStroke,
      updateTextShadow: s.updateTextShadow,
      updateTextPattern: s.updateTextPattern,
      updateTextWarp: s.updateTextWarp,
      renameLayout: s.renameLayout,
      renameLayer: s.renameLayer,
      moveLayout: s.moveLayout,
      moveLayouts: s.moveLayouts,
      copyLayouts: s.copyLayouts,
      pasteLayouts: s.pasteLayouts,
      copyLayoutProperties: s.copyLayoutProperties,
      pasteLayoutProperties: s.pasteLayoutProperties,
      toggleLayoutsHidden: s.toggleLayoutsHidden,
      toggleLayoutsLocked: s.toggleLayoutsLocked,
      toggleLayerLocked: s.toggleLayerLocked,
      toggleLayerHidden: s.toggleLayerHidden,
      setLayersShared: s.setLayersShared,
      resizeArtworkCanvas: s.resizeArtworkCanvas,
      switchPage: s.switchPage,
    })),
  );

// -- Page selectors (narrow on purpose: canvas edits must not re-render the Pages UI) --

/** Number of pages — the "Pages N" trigger. */
export const usePageCount = (): number => useArtworkEditorStore((s) => s.pageMeta.length);

/** Page ids in display order (stable reference while order/ids are unchanged). */
export const usePageIds = (): number[] =>
  useArtworkEditorStore(useShallow((s) => s.pageMeta.map((page) => page.id)));

/** One page's meta — each Pages row subscribes to its own entry only. */
export const usePageMeta = (id: number): ArtworkPageMeta | undefined =>
  useArtworkEditorStore((s) => s.pageMeta.find((page) => page.id === id));

export const useActivePageId = (): number | null => useArtworkEditorStore((s) => s.activePageId);

export const usePendingPageOp = (): PendingPageOperation | null =>
  useArtworkEditorStore((s) => s.pendingPageOp);

/** True when any page has unsaved content changes. */
export const useHasDirtyPages = (): boolean =>
  useArtworkEditorStore((s) => s.dirtyPageIds.length > 0);

/** Active page size = its first board's size (header display + resize dialog initial value). */
export const useActivePageSize = (): { width: number; height: number } | null =>
  useArtworkEditorStore(
    useShallow((s) => {
      const firstBoard = s.layoutItems.find((item) => !item.isCanvas);
      return firstBoard ? { width: firstBoard.width, height: firstBoard.height } : null;
    }),
  );

export type { ArtworkLayer } from '@/stores/artwork/textLayerSlice';
export type { ArtworkVectorSourcePayload } from '@/stores/artwork/vectorLayerSlice';
export { getArtworkLayerKey } from '@/stores/artwork/commonLayerSlice';

// Initialise undo baseline with the default single-layout canvas state so the
// first create/delete/arrange action can be undone immediately.
useArtworkEditorStore.getState().commitCanvas();

useArtworkEditorStore.setState({
  undo: () => {
    _isApplyingUndoRedo = true;
    const snap = _origUndo();
    if (snap) applySnapshot(snap);
    _isApplyingUndoRedo = false;
    return snap;
  },
  redo: () => {
    _isApplyingUndoRedo = true;
    const snap = _origRedo();
    if (snap) applySnapshot(snap);
    _isApplyingUndoRedo = false;
    return snap;
  },
} as Partial<ArtworkEditorState>);

useArtworkEditorStore.setState({
  hydrate: (snapshot) => {
    if (_commitTimer) {
      clearTimeout(_commitTimer);
      _commitTimer = null;
    }
    releaseAutoCommitHolds();
    _isApplyingUndoRedo = true;
    _origHydrate(snapshot);
    _isApplyingUndoRedo = false;
  },
} as Partial<ArtworkEditorState>);

export { normalizeTitle };
