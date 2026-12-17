import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { EditMode } from '@/enums/global.enum';
import { getWarpSessionSnapshot } from '@/hooks/editor/warp/useWarpState';
import {
  selectIsTransformMode,
  useMockupEditorStore,
  useMockupWorkspaceStore,
  usePerspectiveSessionStore,
  useSkewSessionStore,
  useWarpSessionStore,
  type PerspectiveSessionSnapshot,
  type SkewSessionSnapshot,
  type WarpSnapshot,
} from '@/stores/mockup';
import type { MockupEditorState } from '@/stores/mockup/mockupEditorStore';
import type { PerspectivePrintAreaSnapshot } from '@/stores/mockup/perspectiveSessionStore';
import type { SkewSessionBaselinePrintArea } from '@/stores/mockup/skewSessionStore';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

const STORAGE_PREFIX = 'makeit-mockup-transform:';

export const TRANSFORM_SESSION_EDITOR_FIELDS = [
  'skewValues',
  'skewSelectedPresetIndex',
  'perspectiveValues',
  'warpValues',
  'warpMeshHandles',
  'warpSourceMeshHandles',
  'warpMeshTriangles',
  'warpMeshEdges',
  'warpAnchors',
] as const;

type TransformSessionEditorFields = Pick<
  MockupEditorState,
  (typeof TRANSFORM_SESSION_EDITOR_FIELDS)[number]
>;

interface TransformSessionRecord {
  mockupKey: string;
  mode: EditMode;
  printAreaId: string;
  printAreas: PrintAreaData[];
  editor: TransformSessionEditorFields;
  skew: {
    baseline: SkewSessionSnapshot | null;
    baselinePrintArea: SkewSessionBaselinePrintArea | null;
  };
  perspective: {
    baseline: PerspectiveSessionSnapshot | null;
    baselinePrintArea: PerspectivePrintAreaSnapshot | null;
  };
  warp: { baseline: WarpSnapshot | null };
}

const storageKey = (mockupId: number) => `${STORAGE_PREFIX}${mockupId}`;

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

const activeMockupKey = () =>
  useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;

export function writeTransformSession(mockupId: number): void {
  const storage = getStorage();
  if (!storage) return;
  const mockupKey = activeMockupKey();
  if (mockupKey !== String(mockupId)) {
    clearTransformSession(mockupId);
    return;
  }
  const s = useMockupEditorStore.getState();
  const printAreaId = s.selectedPrintAreaId ?? s.selectedNodeId;
  if (!selectIsTransformMode(s) || !printAreaId) return;

  const editor = Object.fromEntries(
    TRANSFORM_SESSION_EDITOR_FIELDS.map((field) => [field, s[field]]),
  ) as TransformSessionEditorFields;
  const skew = useSkewSessionStore.getState();
  const perspective = usePerspectiveSessionStore.getState();
  const record: TransformSessionRecord = {
    mockupKey,
    mode: s.rightPanelMode,
    printAreaId,
    printAreas: s.allPrintAreas[mockupKey] ?? [],
    editor,
    skew: { baseline: skew.baseline, baselinePrintArea: skew.baselinePrintArea },
    perspective: {
      baseline: perspective.baseline?.values ?? null,
      baselinePrintArea: perspective.baselinePrintArea,
    },
    warp: { baseline: useWarpSessionStore.getState().baseline },
  };
  try {
    storage.setItem(storageKey(mockupId), JSON.stringify(record));
  } catch {}
}

export function clearTransformSession(mockupId: number): void {
  getStorage()?.removeItem(storageKey(mockupId));
}

function readTransformSession(mockupId: number): TransformSessionRecord | null {
  const raw = getStorage()?.getItem(storageKey(mockupId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TransformSessionRecord;
  } catch {
    return null;
  }
}

function toPerspectivePrintAreaSnapshot(pa: PrintAreaData): PerspectivePrintAreaSnapshot {
  return {
    id: pa.id,
    left: pa.left,
    top: pa.top,
    width: pa.width,
    height: pa.height,
    perspective: {
      xRotate: pa.perspective?.xRotate ?? 0,
      yRotate: pa.perspective?.yRotate ?? 0,
      zRotate: pa.perspective?.zRotate ?? 0,
      fov: pa.perspective?.fov ?? 0,
      ...(pa.perspective?.cornerDelta ? { cornerDelta: pa.perspective.cornerDelta } : {}),
    },
  };
}

export function restoreTransformSession(mockupId: number): boolean {
  const record = readTransformSession(mockupId);
  if (!record) return false;

  const printArea = record.printAreas.find((pa) => pa.id === record.printAreaId);
  const matchesRoute = record.mockupKey === String(mockupId);
  const hasBaseline =
    (record.mode === EditMode.SKEW && record.skew.baseline) ||
    (record.mode === EditMode.PERSPECTIVE && record.perspective.baseline) ||
    (record.mode === EditMode.WARP && record.warp.baseline);
  if (!matchesRoute || !printArea || !hasBaseline) {
    clearTransformSession(mockupId);
    return false;
  }

  useMockupEditorStore.setState((s) => ({
    allPrintAreas: { ...s.allPrintAreas, [record.mockupKey]: record.printAreas },
    selectedNodeId: record.printAreaId,
    selectedPrintAreaId: record.printAreaId,
    selectedPrintAreaIds: [],
    isPrintAreaSelected: true,
    selectedLayerType: 'print-area',
    rightPanelMode: record.mode,
    perspectiveLiveCorners: null,
    ...record.editor,
  }));

  const { editor } = record;
  if (record.mode === EditMode.SKEW && record.skew.baseline) {
    const session = useSkewSessionStore.getState();
    session.reset(record.skew.baseline, record.skew.baselinePrintArea ?? undefined);
    session.commitFromEditor({
      horizontalSkew: editor.skewValues.horizontalSkew,
      verticalSkew: editor.skewValues.verticalSkew,
      skewSelectedPresetIndex: editor.skewSelectedPresetIndex,
      printArea: { id: printArea.id, left: printArea.left, top: printArea.top },
    });
  } else if (record.mode === EditMode.PERSPECTIVE && record.perspective.baseline) {
    const session = usePerspectiveSessionStore.getState();
    session.reset(record.perspective.baseline, record.perspective.baselinePrintArea ?? undefined);
    session.commitFromEditor(editor.perspectiveValues, toPerspectivePrintAreaSnapshot(printArea));
  } else if (record.mode === EditMode.WARP && record.warp.baseline) {
    const session = useWarpSessionStore.getState();
    session.reset(record.warp.baseline);
    session.commit(getWarpSessionSnapshot());
  }
  return true;
}
