import { describe, expect, it } from 'vitest';
import { create } from 'zustand';
import {
  collapseEqualHistory,
  withUndoRedo,
  type UndoRedoSlice,
} from '@/stores/middleware/withUndoRedo';

// EDGE-CASES-transform-tools / EDGE-CASES-cross-feature — withUndoRedo middleware

interface TestSnap {
  value: number;
}

interface TestState extends UndoRedoSlice<TestSnap> {
  setValue: (v: number) => void;
}

function createStore(equal?: (a: TestSnap, b: TestSnap) => boolean, limit?: number) {
  return create<TestState>()(
    withUndoRedo<TestSnap, TestState>({
      equal: equal ?? ((a, b) => a.value === b.value),
      limit,
    })((set, _get, undoApi) => ({
      ...undoApi,
      setValue: (v) => {
        const snap = { value: v };
        undoApi.commit(snap);
        set({ value: v } as Partial<TestState>);
      },
    })),
  );
}

describe('reset', () => {
  it('sets baseline and present to the initial snapshot', () => {
    const store = createStore();
    store.getState().reset({ value: 10 });
    expect(store.getState().baseline).toEqual({ value: 10 });
    expect(store.getState().present).toEqual({ value: 10 });
    expect(store.getState().past).toEqual([]);
    expect(store.getState().future).toEqual([]);
  });

  it('clears past and future stacks', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    store.getState().reset({ value: 99 });
    expect(store.getState().past).toEqual([]);
    expect(store.getState().future).toEqual([]);
  });
});

describe('commit', () => {
  it('pushes present to past and sets next as present', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    expect(store.getState().present).toEqual({ value: 1 });
    expect(store.getState().past).toEqual([{ value: 0 }]);
  });

  it('clears the future stack on commit', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().undo();
    expect(store.getState().future).toHaveLength(1);
    store.getState().setValue(5);
    expect(store.getState().future).toHaveLength(0);
  });

  it('skips commit when snapshot equals present (via equal fn)', () => {
    const store = createStore();
    store.getState().reset({ value: 5 });
    store.getState().setValue(5); // same value
    expect(store.getState().past).toHaveLength(0);
    expect(store.getState().present).toEqual({ value: 5 });
  });

  it('no-ops when commit is called before reset (present stays null)', () => {
    const store = createStore();
    store.getState().setValue(1);
    expect(store.getState().present).toBeNull();
    expect(store.getState().past).toHaveLength(0);
  });
});

describe('undo', () => {
  it('returns null when nothing to undo (present == baseline)', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    expect(store.getState().undo()).toBeNull();
  });

  it('returns null when session not started', () => {
    const store = createStore();
    expect(store.getState().undo()).toBeNull();
  });

  it('reverts to baseline when undo is called and present differs from baseline', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().commit({ value: 10 });
    // After commit: past=[{value:0}], present={value:10}
    // Undo pops past → present={value:0}
    const result = store.getState().undo();
    expect(result).toEqual({ value: 0 });
    expect(store.getState().present).toEqual({ value: 0 });
  });

  it('returns null and reverts to baseline when past is empty but present differs from baseline', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    // Simulate present diverging from baseline without pushing to past
    store.setState({
      present: { value: 99 },
      baseline: { value: 0 },
      past: [],
      future: [],
    } as unknown as Partial<TestState>);
    const result = store.getState().undo();
    expect(result).toEqual({ value: 0 });
    expect(store.getState().present).toEqual({ value: 0 });
  });

  it('walks back through multiple commits to baseline', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    store.getState().setValue(3);
    store.getState().undo();
    expect(store.getState().present).toEqual({ value: 2 });
    store.getState().undo();
    expect(store.getState().present).toEqual({ value: 1 });
    store.getState().undo();
    expect(store.getState().present).toEqual({ value: 0 });
    expect(store.getState().undo()).toBeNull();
  });

  it('sets canUndo flag correctly', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    expect(store.getState().canUndo).toBe(false);
    store.getState().setValue(1);
    expect(store.getState().canUndo).toBe(true);
    store.getState().undo();
    expect(store.getState().canUndo).toBe(false);
  });
});

describe('redo', () => {
  it('returns null when nothing to redo', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    expect(store.getState().redo()).toBeNull();
  });

  it('re-applies an undone snapshot', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().undo();
    store.getState().redo();
    expect(store.getState().present).toEqual({ value: 1 });
  });

  it('clears redo after a new commit', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().undo();
    store.getState().setValue(2);
    expect(store.getState().canRedo).toBe(false);
  });
});

describe('limit trimming', () => {
  it('trims the oldest past entries when limit is reached', () => {
    const store = createStore(undefined, 3);
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    store.getState().setValue(3);
    store.getState().setValue(4);
    // past should be capped at 3, keeping newest entries
    expect(store.getState().past).toHaveLength(3);
    // The oldest entry (value:0) should be dropped
    expect(store.getState().past.map((s) => s.value)).toEqual([1, 2, 3]);
    expect(store.getState().present).toEqual({ value: 4 });
  });

  it('keeps all entries when under the limit', () => {
    const store = createStore(undefined, 100);
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    expect(store.getState().past).toHaveLength(2);
  });

  it('trims on redo push too', () => {
    const store = createStore(undefined, 2);
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    store.getState().undo(); // past=[0], present=1, future=[2]
    store.getState().undo(); // past=[], present=0, future=[1,2]
    // redo pushes present to past, which should be trimmed
    store.getState().redo(); // past=[0], present=1
    store.getState().redo(); // past=[0,1], present=2 — past trimmed to limit=2
    expect(store.getState().past).toHaveLength(2);
    expect(store.getState().past.map((s) => s.value)).toEqual([0, 1]);
  });
});

describe('equal function', () => {
  it('uses the custom equal function to skip commits', () => {
    const store = createStore((a, b) => JSON.stringify(a) === JSON.stringify(b));
    store.getState().reset({ value: 0 });
    store.getState().setValue(0); // same snapshot → equal via JSON.stringify
    expect(store.getState().past).toHaveLength(0);
    expect(store.getState().present).toEqual({ value: 0 });
  });

  it('commits when equal returns false for deeply-different objects', () => {
    const store = createStore((a, b) => JSON.stringify(a) === JSON.stringify(b));
    store.getState().reset({ value: 0 } as any);
    store.getState().setValue(1);
    expect(store.getState().past).toHaveLength(1);
  });
});

describe('default deepEqual', () => {
  function createStoreDefault() {
    interface Snap {
      items: { id: string; payload?: unknown }[];
      activeId: string;
    }
    return create<UndoRedoSlice<Snap> & { commit: (s: Snap) => void }>()(
      withUndoRedo<Snap, UndoRedoSlice<Snap> & { commit: (s: Snap) => void }>()(
        (_set, _get, undoApi) => ({
          ...undoApi,
          commit: (s) => undoApi.commit(s),
        }),
      ),
    );
  }

  it('skips commit when snapshot is referentially equal', () => {
    const store = createStoreDefault();
    const snap = { items: [], activeId: 'a' };
    store.getState().reset(snap);
    store.getState().commit(snap);
    expect(store.getState().past).toHaveLength(0);
    expect(store.getState().present).toBe(snap);
  });

  it('skips commit when snapshot is deeply equal (different reference)', () => {
    const store = createStoreDefault();
    store.getState().reset({ items: [{ id: 'x' }], activeId: 'a' });
    store.getState().commit({ items: [{ id: 'x' }], activeId: 'a' });
    expect(store.getState().past).toHaveLength(0);
  });

  it('commits when snapshot differs', () => {
    const store = createStoreDefault();
    store.getState().reset({ items: [{ id: 'x' }], activeId: 'a' });
    store.getState().commit({ items: [{ id: 'y' }], activeId: 'a' });
    expect(store.getState().past).toHaveLength(1);
  });

  it('commits when nested array length differs', () => {
    const store = createStoreDefault();
    store.getState().reset({ items: [{ id: 'x' }], activeId: 'a' });
    store.getState().commit({ items: [{ id: 'x' }, { id: 'y' }], activeId: 'a' });
    expect(store.getState().past).toHaveLength(1);
  });

  it('commits when a nested field changes', () => {
    const store = createStoreDefault();
    store.getState().reset({ items: [{ id: 'x', payload: { n: 1 } }], activeId: 'a' });
    store.getState().commit({ items: [{ id: 'x', payload: { n: 2 } }], activeId: 'a' });
    expect(store.getState().past).toHaveLength(1);
  });

  it('skips commit for key-order-only difference (order-independent)', () => {
    const store = createStoreDefault();
    store.getState().reset({ items: [{ id: 'x' }], activeId: 'a' } as any);
    store.getState().commit({ activeId: 'a', items: [{ id: 'x' }] } as any);
    expect(store.getState().past).toHaveLength(0);
  });

  it('handles null snapshots', () => {
    const store = createStoreDefault();
    store.getState().reset(null as any);
    store.getState().commit(null as any);
    expect(store.getState().past).toHaveLength(0);
  });
});

describe('clear', () => {
  it('wipes all undo/redo state', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().clear();
    expect(store.getState().baseline).toBeNull();
    expect(store.getState().present).toBeNull();
    expect(store.getState().past).toEqual([]);
    expect(store.getState().future).toEqual([]);
    expect(store.getState().canUndo).toBe(false);
    expect(store.getState().canRedo).toBe(false);
  });
});

// Additive-only per protected-areas.md — used by artwork pageSlice.switchPage
// so a page switch never becomes its own undo/redo history entry.
describe('replacePresent', () => {
  it('swaps present without pushing the old present onto past', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1); // past=[0], present=1
    store.getState().replacePresent({ value: 5 });
    expect(store.getState().present).toEqual({ value: 5 });
    expect(store.getState().past).toEqual([{ value: 0 }]); // unchanged, no new entry
  });

  it('does not touch future', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().undo(); // future=[1]
    store.getState().replacePresent({ value: 9 });
    expect(store.getState().future).toEqual([{ value: 1 }]);
  });

  it('replaces baseline too when past is empty (keeps baseline == present invariant)', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().replacePresent({ value: 42 });
    expect(store.getState().baseline).toEqual({ value: 42 });
    expect(store.getState().present).toEqual({ value: 42 });
    // No false diff — canUndo stays false since baseline was replaced too.
    expect(store.getState().canUndo).toBe(false);
  });

  it('keeps baseline unchanged when past is non-empty', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1); // past=[0]
    store.getState().replacePresent({ value: 99 });
    expect(store.getState().baseline).toEqual({ value: 0 });
  });

  it('is a no-op when called before reset (present is null)', () => {
    const store = createStore();
    store.getState().replacePresent({ value: 1 });
    expect(store.getState().present).toBeNull();
    expect(store.getState().baseline).toBeNull();
  });

  it('a subsequent equal commit is skipped (the point of using it for page switch)', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1); // past=[0], present=1
    store.getState().replacePresent({ value: 7 });
    // Simulates the pending auto-commit timer firing with the now-current snapshot.
    store.getState().commit({ value: 7 });
    expect(store.getState().past).toEqual([{ value: 0 }]); // no new entry pushed
    expect(store.getState().present).toEqual({ value: 7 });
  });
});

describe('collapseEqualHistory', () => {
  const equal = (a: TestSnap, b: TestSnap) => a.value === b.value;
  const snap = (value: number): TestSnap => ({ value });

  it('returns the same history when no neighbours are equal', () => {
    const history = {
      baseline: snap(0),
      present: snap(2),
      past: [snap(0), snap(1)],
      future: [snap(3)],
    };
    expect(collapseEqualHistory(history, equal)).toBe(history);
  });

  it('drops past entries that equal their neighbour or the present', () => {
    const collapsed = collapseEqualHistory(
      {
        baseline: snap(0),
        present: snap(2),
        past: [snap(0), snap(1), snap(1), snap(2), snap(2)],
        future: [],
      },
      equal,
    );
    expect(collapsed.past).toEqual([snap(0), snap(1)]);
    expect(collapsed.present).toEqual(snap(2));
  });

  it('drops future entries that equal the present or their neighbour', () => {
    const collapsed = collapseEqualHistory(
      { baseline: snap(0), present: snap(1), past: [snap(0)], future: [snap(1), snap(2), snap(2)] },
      equal,
    );
    expect(collapsed.future).toEqual([snap(2)]);
    expect(collapsed.past).toEqual([snap(0)]);
  });

  it('re-anchors the baseline on the present when the past empties onto it', () => {
    const present = snap(0);
    const collapsed = collapseEqualHistory(
      { baseline: snap(0), present, past: [snap(0)], future: [] },
      equal,
    );
    expect(collapsed.past).toEqual([]);
    expect(collapsed.baseline).toBe(present);
  });

  it('leaves a history without a present untouched', () => {
    const history = { baseline: null, present: null, past: [], future: [] };
    expect(collapseEqualHistory(history, equal)).toBe(history);
  });
});

describe('collapseHistory', () => {
  it('removes an entry that a rewrite made equal to the present and clears canUndo', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.setState({ present: { value: 0 } });
    store.getState().collapseHistory();
    expect(store.getState().past).toEqual([]);
    expect(store.getState().canUndo).toBe(false);
    expect(store.getState().undo()).toBeNull();
  });

  it('keeps the remaining steps undoable', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(2);
    store.setState({ present: { value: 1 } });
    store.getState().collapseHistory();
    expect(store.getState().past).toEqual([{ value: 0 }]);
    expect(store.getState().canUndo).toBe(true);
    expect(store.getState().undo()).toEqual({ value: 0 });
  });

  it('uses the comparison passed in over the store default', () => {
    const store = createStore();
    store.getState().reset({ value: 0 });
    store.getState().setValue(1);
    store.getState().setValue(3);
    store.getState().collapseHistory((a, b) => a.value % 2 === b.value % 2);
    expect(store.getState().past).toEqual([{ value: 0 }]);
    expect(store.getState().present).toEqual({ value: 3 });
  });
});
