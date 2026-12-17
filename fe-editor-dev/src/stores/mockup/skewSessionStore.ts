import { create } from 'zustand';

export type SkewSessionBaselinePrintArea = {
  id: string;
  left: number;
  top: number;
};

export type SkewSessionSnapshot = {
  horizontalSkew: number;
  verticalSkew: number;
  skewSelectedPresetIndex: number | null;
  printArea?: SkewSessionBaselinePrintArea | null;
};

const printAreaEqual = (
  a: SkewSessionBaselinePrintArea | null | undefined,
  b: SkewSessionBaselinePrintArea | null | undefined,
) => {
  if (!a || !b) return !a && !b;
  return a.id === b.id && a.left === b.left && a.top === b.top;
};

const snapEqual = (a: SkewSessionSnapshot | null, b: SkewSessionSnapshot | null) => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.horizontalSkew === b.horizontalSkew &&
    a.verticalSkew === b.verticalSkew &&
    a.skewSelectedPresetIndex === b.skewSelectedPresetIndex &&
    printAreaEqual(a.printArea, b.printArea)
  );
};

const computeFlags = (s: {
  baseline: SkewSessionSnapshot | null;
  present: SkewSessionSnapshot | null;
  past: SkewSessionSnapshot[];
  future: SkewSessionSnapshot[];
}) => {
  const canUndo =
    s.past.length > 0 || (!!s.present && !!s.baseline && !snapEqual(s.present, s.baseline));
  const canRedo = s.future.length > 0;
  return { canUndoSkew: canUndo, canRedoSkew: canRedo };
};

interface SkewSessionState {
  baseline: SkewSessionSnapshot | null;
  baselinePrintArea: SkewSessionBaselinePrintArea | null;
  present: SkewSessionSnapshot | null;
  past: SkewSessionSnapshot[];
  future: SkewSessionSnapshot[];
  canUndoSkew: boolean;
  canRedoSkew: boolean;
  reset: (initial: SkewSessionSnapshot, printArea?: SkewSessionBaselinePrintArea) => void;
  commitFromEditor: (next: SkewSessionSnapshot) => void;
  undo: () => SkewSessionSnapshot | null;
  redo: () => SkewSessionSnapshot | null;
  clear: () => void;
}

export const useSkewSessionStore = create<SkewSessionState>((set, get) => ({
  baseline: null,
  baselinePrintArea: null,
  present: null,
  past: [],
  future: [],
  canUndoSkew: false,
  canRedoSkew: false,

  reset: (initial, printArea) => {
    const entry = printArea ? { ...initial, printArea } : initial;
    set({
      baseline: entry,
      baselinePrintArea: printArea ?? null,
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

  commitFromEditor: (next) => {
    const { present, past, baseline } = get();
    if (!present) return;
    if (snapEqual(present, next)) return;
    const newPast = [...past, present];
    set({
      past: newPast,
      present: next,
      future: [],
      ...computeFlags({ baseline, present: next, past: newPast, future: [] }),
    });
  },

  undo: () => {
    const { past, present, future, baseline } = get();
    if (!present || !baseline) return null;

    if (past.length === 0) {
      if (snapEqual(present, baseline)) return null;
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
      canUndoSkew: false,
      canRedoSkew: false,
    });
  },
}));
