import { beforeEach, describe, expect, it } from 'vitest';
import { useSkewSessionStore, type SkewSessionSnapshot } from '@/stores/mockup/skewSessionStore';

// EDGE-CASES-transform-tools — skew session undo/redo

const snap = (
  horizontalSkew: number,
  verticalSkew = 0,
  idx: number | null = null,
): SkewSessionSnapshot => ({
  horizontalSkew,
  verticalSkew,
  skewSelectedPresetIndex: idx,
});

const store = () => useSkewSessionStore.getState();

beforeEach(() => {
  store().clear();
});

describe('reset', () => {
  it('sets baseline and present to the initial snapshot', () => {
    store().reset(snap(0));
    expect(store().baseline).toEqual(snap(0));
    expect(store().present).toEqual(snap(0));
    expect(store().canUndoSkew).toBe(false);
    expect(store().canRedoSkew).toBe(false);
  });

  it('stores the baseline print area when provided', () => {
    store().reset(snap(0), { id: 'pa1', left: 10, top: 20 });
    expect(store().baselinePrintArea).toEqual({ id: 'pa1', left: 10, top: 20 });
  });
});

describe('commitFromEditor', () => {
  it('pushes the current present to past and sets the new snapshot as present', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    expect(store().present).toEqual(snap(15));
    expect(store().past).toHaveLength(1);
    expect(store().past[0]).toEqual(snap(0));
  });

  it('clears the future stack on commit', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().undo();
    expect(store().future).toHaveLength(1);
    store().commitFromEditor(snap(20));
    expect(store().future).toHaveLength(0);
  });

  it('is a no-op when the snapshot equals present', () => {
    store().reset(snap(15));
    store().commitFromEditor(snap(15));
    expect(store().past).toHaveLength(0);
  });

  it('is a no-op when present is null (session not started)', () => {
    store().commitFromEditor(snap(15));
    expect(store().present).toBeNull();
  });
});

describe('undo', () => {
  it('returns null when there is nothing to undo', () => {
    store().reset(snap(0));
    expect(store().undo()).toBeNull();
  });

  it('reverts to baseline when past is empty but present differs', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    // undo past is empty after the first commit? No: commit pushes present to past.
    // After commitFromEditor(snap(15)): past=[snap(0)], present=snap(15)
    // undo → present=snap(0)
    const result = store().undo();
    expect(result).toEqual(snap(0));
    expect(store().present).toEqual(snap(0));
  });

  it('walks back through multiple commits', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(10));
    store().commitFromEditor(snap(20));
    store().commitFromEditor(snap(30));
    store().undo();
    expect(store().present).toEqual(snap(20));
    store().undo();
    expect(store().present).toEqual(snap(10));
    store().undo();
    expect(store().present).toEqual(snap(0));
    // Now at baseline — undo returns null
    expect(store().undo()).toBeNull();
  });
});

describe('redo', () => {
  it('returns null when there is nothing to redo', () => {
    store().reset(snap(0));
    expect(store().redo()).toBeNull();
  });

  it('re-applies an undone snapshot', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().undo();
    store().redo();
    expect(store().present).toEqual(snap(15));
  });
});

describe('canUndoSkew / canRedoSkew flags', () => {
  it('canUndoSkew is true when present differs from baseline', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    expect(store().canUndoSkew).toBe(true);
  });

  it('canRedoSkew is true after undo', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().undo();
    expect(store().canRedoSkew).toBe(true);
  });
});

describe('print area position in snapshots', () => {
  const pos = (left: number, top = 150) => ({ id: 'pa1', left, top });

  it('reset embeds the baseline print area into the baseline snapshot', () => {
    store().reset(snap(0), pos(150));
    expect(store().baseline).toEqual({ ...snap(0), printArea: pos(150) });
    expect(store().canUndoSkew).toBe(false);
  });

  it('records an entry when only the position changes', () => {
    store().reset(snap(10), pos(150));
    store().commitFromEditor({ ...snap(10), printArea: pos(100) });
    expect(store().past).toHaveLength(1);
    expect(store().canUndoSkew).toBe(true);
  });

  it('is a no-op when skew and position both match present', () => {
    store().reset(snap(10), pos(150));
    store().commitFromEditor({ ...snap(10), printArea: pos(150) });
    expect(store().past).toHaveLength(0);
  });

  it('treats a missing print area and a null print area as equal', () => {
    store().reset(snap(10));
    store().commitFromEditor({ ...snap(10), printArea: null });
    expect(store().past).toHaveLength(0);
    expect(store().canUndoSkew).toBe(false);
  });

  it('undo and redo return the position stored with each entry', () => {
    store().reset(snap(0), pos(150));
    store().commitFromEditor({ ...snap(14), printArea: pos(100) });
    store().commitFromEditor({ ...snap(28), printArea: pos(44) });
    expect(store().undo()).toEqual({ ...snap(14), printArea: pos(100) });
    expect(store().undo()).toEqual({ ...snap(0), printArea: pos(150) });
    expect(store().redo()).toEqual({ ...snap(14), printArea: pos(100) });
  });
});

describe('clear', () => {
  it('resets all state to null/empty', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().clear();
    expect(store().baseline).toBeNull();
    expect(store().present).toBeNull();
    expect(store().past).toEqual([]);
    expect(store().future).toEqual([]);
    expect(store().canUndoSkew).toBe(false);
    expect(store().canRedoSkew).toBe(false);
  });
});
