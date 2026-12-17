import { create } from 'zustand';
import type { PerspectiveCornerQuad } from '@makeit-pod/core/mockup/model/mockup';

export type PerspectiveSessionSnapshot = {
  xRotate: number;
  yRotate: number;
  zRotate: number;
  fov: number;
};

export type PerspectivePrintAreaSnapshot = {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  perspective: PerspectiveSessionSnapshot & {
    cornerDelta?: PerspectiveCornerQuad;
  };
};

export type PerspectiveSessionEntry = {
  values: PerspectiveSessionSnapshot;
  printArea: PerspectivePrintAreaSnapshot | null;
};

const snapEqual = (a: PerspectiveSessionSnapshot | null, b: PerspectiveSessionSnapshot | null) => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.xRotate === b.xRotate && a.yRotate === b.yRotate && a.zRotate === b.zRotate && a.fov === b.fov
  );
};

const printAreaEqual = (
  a: PerspectivePrintAreaSnapshot | null,
  b: PerspectivePrintAreaSnapshot | null,
) => {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.id !== b.id) return false;
  if (a.left !== b.left || a.top !== b.top || a.width !== b.width || a.height !== b.height)
    return false;

  const ap = a.perspective;
  const bp = b.perspective;
  if (
    ap.xRotate !== bp.xRotate ||
    ap.yRotate !== bp.yRotate ||
    ap.zRotate !== bp.zRotate ||
    ap.fov !== bp.fov
  ) {
    return false;
  }

  const ac = ap.cornerDelta ?? null;
  const bc = bp.cornerDelta ?? null;
  if (ac === bc) return true;
  if (!ac || !bc) return false;
  for (let i = 0; i < 4; i++) {
    if (ac[i].x !== bc[i].x || ac[i].y !== bc[i].y) return false;
  }
  return true;
};

const entryEqual = (a: PerspectiveSessionEntry | null, b: PerspectiveSessionEntry | null) => {
  if (a === b) return true;
  if (!a || !b) return false;
  return snapEqual(a.values, b.values) && printAreaEqual(a.printArea, b.printArea);
};

const computeFlags = (s: {
  baseline: PerspectiveSessionEntry | null;
  present: PerspectiveSessionEntry | null;
  past: PerspectiveSessionEntry[];
  future: PerspectiveSessionEntry[];
}) => {
  const canUndo =
    s.past.length > 0 || (!!s.present && !!s.baseline && !entryEqual(s.present, s.baseline));
  const canRedo = s.future.length > 0;
  return { canUndoPerspective: canUndo, canRedoPerspective: canRedo };
};

interface PerspectiveSessionState {
  baseline: PerspectiveSessionEntry | null;
  baselinePrintArea: PerspectivePrintAreaSnapshot | null;
  present: PerspectiveSessionEntry | null;
  past: PerspectiveSessionEntry[];
  future: PerspectiveSessionEntry[];
  canUndoPerspective: boolean;
  canRedoPerspective: boolean;
  reset: (
    initial: PerspectiveSessionSnapshot,
    baselinePrintArea?: PerspectivePrintAreaSnapshot,
  ) => void;
  commitFromEditor: (
    next: PerspectiveSessionSnapshot,
    printArea?: PerspectivePrintAreaSnapshot | null,
  ) => void;
  undo: () => PerspectiveSessionEntry | null;
  redo: () => PerspectiveSessionEntry | null;
  clear: () => void;
}

export const usePerspectiveSessionStore = create<PerspectiveSessionState>((set, get) => ({
  baseline: null,
  baselinePrintArea: null,
  present: null,
  past: [],
  future: [],
  canUndoPerspective: false,
  canRedoPerspective: false,

  reset: (initial, baselinePrintArea) => {
    const entry: PerspectiveSessionEntry = {
      values: initial,
      printArea: baselinePrintArea ?? null,
    };
    set({
      baseline: entry,
      baselinePrintArea: baselinePrintArea ?? null,
      present: entry,
      past: [],
      future: [],
      ...computeFlags({
        baseline: entry,
        present: entry,
        past: [],
        future: [],
      }),
    });
  },

  commitFromEditor: (next, printArea) => {
    const { present, past, baseline } = get();
    if (!present) return;
    const nextEntry: PerspectiveSessionEntry = {
      values: next,
      printArea: printArea ?? present.printArea,
    };
    if (entryEqual(present, nextEntry)) return;
    const newPast = [...past, present];
    set({
      past: newPast,
      present: nextEntry,
      future: [],
      ...computeFlags({ baseline, present: nextEntry, past: newPast, future: [] }),
    });
  },

  undo: () => {
    const { past, present, future, baseline } = get();
    if (!present || !baseline) return null;

    if (past.length === 0) {
      if (entryEqual(present, baseline)) return null;
      const newFuture = [present, ...future];
      set({
        present: baseline,
        future: newFuture,
        ...computeFlags({ baseline, present: baseline, past, future: newFuture }),
      });
      return baseline;
    }

    const prev = past[past.length - 1];
    const newPast = past.slice(0, -1);
    const newFuture = [present, ...future];
    set({
      past: newPast,
      present: prev,
      future: newFuture,
      ...computeFlags({ baseline, present: prev, past: newPast, future: newFuture }),
    });
    return prev;
  },

  redo: () => {
    const { past, present, future, baseline } = get();
    if (!present || future.length === 0) return null;

    const next = future[0];
    const newFuture = future.slice(1);
    const newPast = [...past, present];
    set({
      past: newPast,
      present: next,
      future: newFuture,
      ...computeFlags({ baseline, present: next, past: newPast, future: newFuture }),
    });
    return next;
  },

  clear: () => {
    set({
      baseline: null,
      baselinePrintArea: null,
      present: null,
      past: [],
      future: [],
      canUndoPerspective: false,
      canRedoPerspective: false,
    });
  },
}));
