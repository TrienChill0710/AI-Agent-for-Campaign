import { create } from 'zustand';
import type Konva from 'konva';
import { EditMode } from '@/enums/global.enum';
import type {
  BackgroundTransform,
  MaskData,
  MockupImageTransform,
  PerspectiveCornerQuad,
  PerspectiveValues,
  PrintAreaData,
  PrintAreaTransform,
  SkewValues,
  WarpAnchor,
  WarpEdge,
  WarpPoint,
  WarpTriangle,
  WarpValues,
} from '@makeit-pod/core/mockup/model/mockup';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { TRANSFORM_MODES } from '@/constants/transformMode.constants';
import { sanitizeImageUrl } from '@/lib/editor/imageUrlSanitizer';
import { useMockupWorkspaceStore } from './mockupWorkspaceStore';
import { withUndoRedo, type UndoRedoSlice } from '@/stores/middleware/withUndoRedo';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import type {
  LeftPanelTab,
  LayerType,
  EditorState,
  PendingPrintAreaConfig,
  PolygonDrawingMode,
  PolygonPoint,
  RemoveBackgroundState,
  FlipType,
  ToolType,
  UnitType,
  ClipboardData,
  PropertiesClipboardData,
} from './types';

// ─── Canvas Snapshot (what gets undo/redo'd) ──────────────────────────────────
// Per-mockup snapshot: only the slice of state belonging to the active
// mockup is captured, so undo/redo on one mockup never touches another.
// `printAreas` is the active mockup's entry in `allPrintAreas`; the two
// transforms are the active entries (mirrored in `allMockupImageTransforms`/
// `allBackgroundTransforms` on switch).

export interface EditorSnapshot {
  printAreas: PrintAreaData[];
  mockupImageTransform: MockupImageTransform;
  backgroundTransform: BackgroundTransform;
}

const EMPTY_PRINT_AREAS_SLICE: PrintAreaData[] = [];

/**
 * Assert image URL schemes at the store setter boundary (TB-3, S-C1): drop any
 * `designImage` / `masks[].src` value whose scheme is not `http(s):` or
 * `data:image/`. Also re-clamp width/height to the print-area minimum.
 */
export function sanitizePrintAreaImageUrls(pa: PrintAreaData): PrintAreaData {
  const designImage = sanitizeImageUrl(pa.designImage);
  const masks = pa.masks?.length
    ? pa.masks
        .map((mask) => ({ ...mask, src: sanitizeImageUrl(mask.src) ?? '' }))
        .filter((mask) => mask.src !== '')
    : pa.masks;
  return {
    ...pa,
    width: Math.max(PRINT_AREA_MIN_SIZE, pa.width),
    height: Math.max(PRINT_AREA_MIN_SIZE, pa.height),
    designImage,
    masks,
  };
}

// ─── Per-mockup undo session (data-only) ─────────────────────────────────────
// Only the snapshot history is stored per mockup; the action functions
// (reset/commit/undo/redo/clear) always come from the live store, so they
// are not captured here — avoids storing stale closures and shrinks memory.

export interface MockupUndoSession {
  baseline: EditorSnapshot | null;
  present: EditorSnapshot | null;
  past: EditorSnapshot[];
  future: EditorSnapshot[];
  canUndo: boolean;
  canRedo: boolean;
}

// ─── Store interface ──────────────────────────────────────────────────────────

export interface MockupEditorState extends UndoRedoSlice<EditorSnapshot> {
  // --- Konva-specific ---
  selectedNodeId: string | null;
  stageRef: React.RefObject<Konva.Stage | null> | null;

  // --- State ---
  activeLeftPanelTab: LeftPanelTab;
  hasPrintArea: boolean;
  allPrintAreas: Record<string, PrintAreaData[]>;
  allMockupImageTransforms: Record<string, MockupImageTransform>;
  allBackgroundTransforms: Record<string, BackgroundTransform>;
  selectedPrintAreaId: string | null;
  selectedPrintAreaIds: string[];
  isPrintAreaSelected: boolean;
  selectedLayerType: LayerType | null;
  printAreaTransform: PrintAreaTransform;
  mockupImageTransform: MockupImageTransform;
  backgroundTransform: BackgroundTransform;
  rightPanelMode: EditMode;
  skewValues: SkewValues;
  skewSelectedPresetIndex: number | null;
  perspectiveValues: PerspectiveValues;
  perspectiveLiveCorners: PerspectiveCornerQuad | null;
  warpValues: WarpValues;
  warpMeshHandles: WarpPoint[];
  warpSourceMeshHandles: WarpPoint[];
  warpMeshTriangles: WarpTriangle[];
  warpMeshEdges: WarpEdge[];
  warpAnchors: WarpAnchor[];
  editorState: EditorState;
  triggerAddPrintArea: boolean;
  pendingPrintAreaConfig: PendingPrintAreaConfig;
  polygonDrawingMode: PolygonDrawingMode;
  currentPolygonPoints: PolygonPoint[];
  currentDesignImageUrl: string | null;
  designImagesMap: Record<string, string>;
  removeBackgroundState: RemoveBackgroundState;
  replaceDesignImage: string | null;
  currentMockupImageUrl: string | null;
  replacedMockupImage: string | null;
  revealAnimation: {
    isAnimating: boolean;
    previousImageUrl: string | null;
    newImageUrl: string | null;
  };
  alignmentAction: { type: AlignmentType | null; timestamp: number };
  flipAction: { type: FlipType | null; timestamp: number };
  rotate90Action: number;
  polygonEditingMode: boolean;
  editingPolygonId: string | null;
  triggerPolygonEdit: number;
  activeTool: ToolType;
  activeUnit: UnitType;
  triggerDuplicate: number;
  clipboard: ClipboardData | null;
  propertiesClipboard: PropertiesClipboardData | null;
  triggerPaste: number;
  triggerBringToFront: number;
  triggerSendToBack: number;
  triggerToggleVisibility: number;
  triggerToggleLock: number;
  zoomLevel: number;
  /** Changes to signal the Background panel to open the Choose color panel */
  openBackgroundColorPicker: number;
  previewMask: MaskData | null;

  /** Per-mockup undo/redo sessions keyed by mockup id. On switch, the
   * outgoing mockup's `past`/`future`/`baseline`/`present` are saved here
   * and the incoming mockup's session is restored (or initialised fresh).
   * This keeps each mockup's history isolated — Ctrl+Z on mockup B never
   * reverts changes made on mockup A. */
  allUndoSessions: Record<string, MockupUndoSession>;
  /** Save the current undo/redo session under the given mockup id. */
  saveUndoSession: (mockupId: string) => void;
  /** Restore (or initialise) the undo/redo session for the given mockup id. */
  loadUndoSession: (mockupId: string) => void;
  /** Clear the undo/redo session for the given mockup id (e.g. on delete). */
  clearUndoSession: (mockupId: string) => void;

  // --- Actions ---
  /**
   * Take a snapshot of the current canvas-relevant state and push it to the
   * undo stack.  Call this after every user action that mutates the canvas
   * (e.g. drag-end, property change, add/delete print area).
   *
   * Automatically calls reset() on first use so the session is properly
   * initialised.
   */
  commitCanvas: () => void;
  commitSnapshot: (snap: EditorSnapshot) => void;
  setPrintAreas: (updater: PrintAreaData[] | ((prev: PrintAreaData[]) => PrintAreaData[])) => void;
  addPrintArea: (area: PrintAreaData) => void;
  bringToFront: (printAreaId: string) => void;
  bringForward: (printAreaId: string) => void;
  sendBackward: (printAreaId: string) => void;
  sendToBack: (printAreaId: string) => void;
  toggleVisibility: (printAreaId: string) => void;
  toggleLock: (printAreaId: string) => void;
  setPerspectiveLiveCorners: (quad: PerspectiveCornerQuad | null) => void;
}

// ─── Initial non-undo state ───────────────────────────────────────────────────

type NonUndoKeys =
  | keyof UndoRedoSlice<EditorSnapshot>
  | 'commitCanvas'
  | 'commitSnapshot'
  | 'saveUndoSession'
  | 'loadUndoSession'
  | 'clearUndoSession'
  | 'setPrintAreas'
  | 'addPrintArea'
  | 'bringToFront'
  | 'bringForward'
  | 'sendBackward'
  | 'sendToBack'
  | 'toggleVisibility'
  | 'toggleLock'
  | 'setPerspectiveLiveCorners';

const initialState: Omit<MockupEditorState, NonUndoKeys> = {
  selectedNodeId: null,
  stageRef: null,
  // Same defaults as MockupEditorState
  activeLeftPanelTab: null,
  hasPrintArea: false,
  allPrintAreas: {},
  allMockupImageTransforms: {},
  allBackgroundTransforms: {},
  selectedPrintAreaId: null,
  selectedPrintAreaIds: [],
  isPrintAreaSelected: false,
  selectedLayerType: null,
  printAreaTransform: {
    width: 294,
    height: 294,
    rotation: 0,
    lockAspectRatio: true,
    opacity: 100,
    blendingMode: 'normal',
  },
  mockupImageTransform: {
    x: -1,
    y: -1,
    width: 500,
    height: 500,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    lockAspectRatio: true,
    opacity: 100,
    blendingMode: 'normal',
    fillMode: 'fill',
  },
  backgroundTransform: {
    color: '#FFFFFF',
    opacity: 100,
    width: 500,
    height: 500,
    mode: 'solid',
    gradientStart: { color: '#FFFFFF', opacity: 100 },
    gradientEnd: { color: '#999999', opacity: 100 },
  },
  rightPanelMode: EditMode.TUTORIAL,
  skewValues: { horizontalSkew: 0, verticalSkew: 0 },
  skewSelectedPresetIndex: null,
  perspectiveValues: { xRotate: 0, yRotate: 0, zRotate: 0, fov: 0 },
  perspectiveLiveCorners: null,
  warpValues: { strength: 0, horizontal: 0, vertical: 0 },
  warpMeshHandles: [],
  warpSourceMeshHandles: [],
  warpMeshTriangles: [],
  warpMeshEdges: [],
  warpAnchors: [],
  editorState: { printArea: null, designImage: null },
  triggerAddPrintArea: false,
  pendingPrintAreaConfig: {
    width: 150,
    height: 150,
    dpi: 72,
    patternColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  polygonDrawingMode: 'idle',
  currentPolygonPoints: [],
  currentDesignImageUrl: null,
  designImagesMap: {},
  removeBackgroundState: { isProcessing: false, progress: 0, error: null },
  replaceDesignImage: null,
  currentMockupImageUrl: null,
  replacedMockupImage: null,
  revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
  alignmentAction: { type: null, timestamp: 0 },
  flipAction: { type: null, timestamp: 0 },
  rotate90Action: 0,
  polygonEditingMode: false,
  editingPolygonId: null,
  triggerPolygonEdit: 0,
  activeTool: 'select',
  activeUnit: 'px',
  triggerDuplicate: 0,
  clipboard: null,
  propertiesClipboard: null,
  triggerPaste: 0,
  triggerBringToFront: 0,
  triggerSendToBack: 0,
  triggerToggleVisibility: 0,
  triggerToggleLock: 0,
  zoomLevel: 100,
  openBackgroundColorPicker: 0,
  previewMask: null,
  allUndoSessions: {},
};

// ─── Snapshot helper ──────────────────────────────────────────────────────────

function snapFrom(s: MockupEditorState): EditorSnapshot {
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  return {
    printAreas: s.allPrintAreas[activeId] ?? EMPTY_PRINT_AREAS_SLICE,
    mockupImageTransform: s.mockupImageTransform,
    backgroundTransform: s.backgroundTransform,
  };
}

/** Apply a per-mockup snapshot back to the store, merging `printAreas`
 * into the active mockup's entry in `allPrintAreas`. */
function applySnapshot(s: MockupEditorState, snap: EditorSnapshot): Partial<MockupEditorState> {
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  return {
    allPrintAreas: { ...s.allPrintAreas, [activeId]: snap.printAreas },
    mockupImageTransform: snap.mockupImageTransform,
    backgroundTransform: snap.backgroundTransform,
  } as Partial<MockupEditorState>;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useMockupEditorStore = create<MockupEditorState>()(
  withUndoRedo<EditorSnapshot, MockupEditorState>({
    limit: 100,
  })((set, get, undoApi) => ({
    ...initialState,
    ...undoApi,

    // ── Override undo/redo to also apply the snapshot back to the store ──────
    // The guard flag is set so the module-level auto-commit subscriber skips
    // the snapshot mutation that undo/redo itself triggers. The flag must
    // stay set through `set()` (which triggers the subscriber) and reset only
    // after — otherwise the subscriber fires with guard=false and commits a
    // spurious entry.
    undo: () => {
      _isApplyingUndoRedo = true;
      try {
        const snap = undoApi.undo();
        if (snap) {
          set(applySnapshot(get(), snap));
        }
        return snap;
      } finally {
        _isApplyingUndoRedo = false;
      }
    },

    redo: () => {
      _isApplyingUndoRedo = true;
      try {
        const snap = undoApi.redo();
        if (snap) {
          set(applySnapshot(get(), snap));
        }
        return snap;
      } finally {
        _isApplyingUndoRedo = false;
      }
    },

    // ── commitCanvas ─────────────────────────────────────────────────────────
    commitCanvas: () => get().commitSnapshot(snapFrom(get())),

    commitSnapshot: (snap) => {
      const s = get();
      // Auto-initialise session on first commit. Guard against the auto-commit
      // race: if the debounced subscriber fires after the first edit, the
      // snapshot already reflects the edit. Only reset when there is no
      // present AND no baseline (truly first commit after store creation);
      // otherwise commit into the existing session.
      if (s.present == null && s.baseline == null) {
        undoApi.reset(snap);
      } else {
        undoApi.commit(snap);
      }
    },

    // ── Per-mockup undo session management ──────────────────────────────────
    saveUndoSession: (mockupId) => {
      const s = get();
      set({
        allUndoSessions: {
          ...s.allUndoSessions,
          [mockupId]: {
            baseline: s.baseline,
            present: s.present,
            past: s.past,
            future: s.future,
            canUndo: s.canUndo,
            canRedo: s.canRedo,
          },
        },
      });
    },

    loadUndoSession: (mockupId) => {
      const s = get();
      const saved = s.allUndoSessions[mockupId];
      if (saved) {
        // Restore the saved session for this mockup.
        set({
          baseline: saved.baseline,
          present: saved.present,
          past: saved.past,
          future: saved.future,
          canUndo: saved.canUndo,
          canRedo: saved.canRedo,
        } as Partial<MockupEditorState>);
      } else {
        // No prior session for this mockup — start a fresh one anchored to
        // the current snapshot so the first undo reverts to this baseline.
        const snap = snapFrom(get());
        undoApi.reset(snap);
      }
    },

    clearUndoSession: (mockupId) => {
      const s = get();
      if (!(mockupId in s.allUndoSessions)) return;
      const next = { ...s.allUndoSessions };
      delete next[mockupId];
      set({ allUndoSessions: next });
    },

    // ── Print area mutations ──────────────────────────────────────────────────
    setPrintAreas: (updater) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const prev = s.allPrintAreas[activeId] ?? EMPTY_PRINT_AREAS_SLICE;
        const next =
          typeof updater === 'function'
            ? (updater as (p: PrintAreaData[]) => PrintAreaData[])(prev)
            : updater;
        if (next === prev) return s;
        const clamped = next.map((pa) => sanitizePrintAreaImageUrls(pa));
        return { allPrintAreas: { ...s.allPrintAreas, [activeId]: clamped } };
      });
    },

    addPrintArea: (area) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const prev = s.allPrintAreas[activeId] ?? EMPTY_PRINT_AREAS_SLICE;
        return {
          allPrintAreas: {
            ...s.allPrintAreas,
            [activeId]: [...prev, sanitizePrintAreaImageUrls(area)],
          },
          selectedNodeId: area.id,
          selectedPrintAreaId: area.id,
          isPrintAreaSelected: true,
          selectedLayerType: 'print-area' as const,
          triggerAddPrintArea: false,
          rightPanelMode: EditMode.PROPERTIES,
        };
      });
    },

    bringToFront: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const arr = [...(s.allPrintAreas[activeId] ?? [])];
        const idx = arr.findIndex((pa) => pa.id === id);
        if (idx < 0) return s;
        arr.push(arr.splice(idx, 1)[0]);
        return { allPrintAreas: { ...s.allPrintAreas, [activeId]: arr } };
      });
    },

    bringForward: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const arr = [...(s.allPrintAreas[activeId] ?? [])];
        const idx = arr.findIndex((pa) => pa.id === id);
        if (idx < 0 || idx >= arr.length - 1) return s;
        [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
        return { allPrintAreas: { ...s.allPrintAreas, [activeId]: arr } };
      });
    },

    sendBackward: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const arr = [...(s.allPrintAreas[activeId] ?? [])];
        const idx = arr.findIndex((pa) => pa.id === id);
        if (idx <= 0) return s;
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        return { allPrintAreas: { ...s.allPrintAreas, [activeId]: arr } };
      });
    },

    sendToBack: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => {
        const arr = [...(s.allPrintAreas[activeId] ?? [])];
        const idx = arr.findIndex((pa) => pa.id === id);
        if (idx < 0) return s;
        arr.unshift(arr.splice(idx, 1)[0]);
        return { allPrintAreas: { ...s.allPrintAreas, [activeId]: arr } };
      });
    },

    toggleVisibility: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => ({
        allPrintAreas: {
          ...s.allPrintAreas,
          [activeId]: (s.allPrintAreas[activeId] ?? []).map((pa) =>
            pa.id === id ? { ...pa, visible: !pa.visible } : pa,
          ),
        },
      }));
    },

    toggleLock: (id) => {
      const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
      set((s) => ({
        allPrintAreas: {
          ...s.allPrintAreas,
          [activeId]: (s.allPrintAreas[activeId] ?? []).map((pa) =>
            pa.id === id ? { ...pa, locked: !pa.locked } : pa,
          ),
        },
      }));
    },

    setPerspectiveLiveCorners: (quad) => set({ perspectiveLiveCorners: quad }),
  })),
);

// ─── Auto-commit on snapshot change (debounced) ───────────────────────────────
//
// Subscribe to changes in the canvas-relevant fields. When any of them change
// AND the store is not currently applying an undo/redo, debounce-commit the
// new snapshot so Ctrl+Z works without callers needing to call commitCanvas().
//
// Debounce: 100 ms — coalesces rapid slider drags into one history entry
// while still capturing distinct actions (e.g. two separate clicks > 100 ms apart).

let _commitTimer: ReturnType<typeof setTimeout> | null = null;
let _isApplyingUndoRedo = false;
// Suppress auto-commit during a mockup switch — `useMockupSelect` saves the
// outgoing mockup's transforms and loads the incoming mockup's transforms,
// which mutates snapshot fields and would otherwise push a spurious undo
// entry. `activeMockupId` is not part of the snapshot, so such an entry would
// make Ctrl+Z revert transforms of a different mockup. The flag is scoped to
// the switch only; subsequent genuine edits still commit normally.
let _isSwitchingMockup = false;

export function beginMockupSwitch(): void {
  _isSwitchingMockup = true;
}

export function endMockupSwitch(): void {
  _isSwitchingMockup = false;
}

useMockupEditorStore.subscribe((next, prev) => {
  // Ignore changes triggered by undo/redo itself
  if (_isApplyingUndoRedo) return;
  // Ignore changes triggered by a mockup switch (save/load transforms)
  if (_isSwitchingMockup) return;

  const wasTransformMode = TRANSFORM_MODES.includes(prev.rightPanelMode);
  const isTransformMode = TRANSFORM_MODES.includes(next.rightPanelMode);

  if (isTransformMode) {
    if (!wasTransformMode && _commitTimer) {
      clearTimeout(_commitTimer);
      _commitTimer = null;
      next.commitSnapshot(snapFrom(prev));
    }
    return;
  }

  const changed =
    wasTransformMode ||
    next.allPrintAreas !== prev.allPrintAreas ||
    next.mockupImageTransform !== prev.mockupImageTransform ||
    next.backgroundTransform !== prev.backgroundTransform;

  if (!changed) return;

  if (_commitTimer) clearTimeout(_commitTimer);
  _commitTimer = setTimeout(() => {
    _commitTimer = null;
    useMockupEditorStore.getState().commitCanvas();
  }, 100);
});
