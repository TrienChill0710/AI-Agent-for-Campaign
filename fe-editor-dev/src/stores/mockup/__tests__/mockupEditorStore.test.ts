import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { EditMode } from '@/enums/global.enum';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import {
  useMockupEditorStore,
  beginMockupSwitch,
  endMockupSwitch,
} from '@/stores/mockup/mockupEditorStore';
import { useMockupWorkspaceStore } from '@/stores/mockup/mockupWorkspaceStore';

// US-007, US-008, EDGE-CASES-canvas-editor — print area CRUD, z-order, visibility, lock, undo/redo

function pa(overrides: Partial<PrintAreaData> & { id: string }): PrintAreaData {
  return {
    ...createDefaultPrintArea(overrides.id, 500, 500),
    name: `PA ${overrides.id}`,
    ...overrides,
  };
}

function seedPrintAreas(areas: PrintAreaData[], activeMockupId: string | null = null) {
  useMockupWorkspaceStore.setState({
    selectedMockups: [],
    activeMockupId,
    mockupCounter: 0,
  });
  const key = activeMockupId ?? DEFAULT_MOCKUP_KEY;
  useMockupEditorStore.setState({
    allPrintAreas: { [key]: areas },
    selectedPrintAreaId: areas[0]?.id ?? null,
    selectedPrintAreaIds: areas[0] ? [areas[0].id] : [],
    isPrintAreaSelected: areas.length > 0,
    selectedLayerType: areas.length > 0 ? 'print-area' : null,
    selectedNodeId: areas[0]?.id ?? null,
  });
}

const store = () => useMockupEditorStore.getState();
const activeKey = () => useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
const currentPAs = () => store().allPrintAreas[activeKey()] ?? [];

beforeEach(() => {
  useMockupWorkspaceStore.setState({ selectedMockups: [], activeMockupId: null, mockupCounter: 0 });
  useMockupEditorStore.setState({
    allPrintAreas: {},
    selectedPrintAreaId: null,
    selectedPrintAreaIds: [],
    isPrintAreaSelected: false,
    selectedLayerType: null,
    selectedNodeId: null,
    baseline: null,
    present: null,
    past: [],
    future: [],
    canUndo: false,
    canRedo: false,
  });
  vi.useFakeTimers();
});

// ─── setPrintAreas ─────────────────────────────────────────────────────────────

describe('setPrintAreas (US-007)', () => {
  it('sets the print area list for the active mockup', () => {
    seedPrintAreas([]);
    store().setPrintAreas([pa({ id: 'pa1' })]);
    expect(currentPAs()).toHaveLength(1);
    expect(currentPAs()[0].id).toBe('pa1');
  });

  it('accepts a function updater', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    expect(currentPAs().map((p) => p.id)).toEqual(['pa1', 'pa2']);
  });

  it('does not mutate when updater returns the same reference', () => {
    const areas = [pa({ id: 'pa1' })];
    seedPrintAreas(areas);
    store().setPrintAreas((prev) => prev);
    expect(currentPAs()).toBe(areas);
  });

  it('writes to the correct mockup key', () => {
    useMockupWorkspaceStore.setState({
      selectedMockups: [],
      activeMockupId: 'mock-A',
      mockupCounter: 0,
    });
    store().setPrintAreas([pa({ id: 'paA1' })]);
    useMockupWorkspaceStore.setState({ activeMockupId: 'mock-B' });
    store().setPrintAreas([pa({ id: 'paB1' })]);
    expect(store().allPrintAreas['mock-A']).toHaveLength(1);
    expect(store().allPrintAreas['mock-B']).toHaveLength(1);
  });
});

// ─── addPrintArea ──────────────────────────────────────────────────────────────

describe('addPrintArea (US-007)', () => {
  it('appends a new print area', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().addPrintArea(pa({ id: 'pa2' }));
    expect(currentPAs()).toHaveLength(2);
    expect(currentPAs()[1].id).toBe('pa2');
  });

  it('selects the newly added print area', () => {
    seedPrintAreas([]);
    store().addPrintArea(pa({ id: 'pa1' }));
    expect(store().selectedPrintAreaId).toBe('pa1');
    expect(store().selectedNodeId).toBe('pa1');
    expect(store().isPrintAreaSelected).toBe(true);
    expect(store().selectedLayerType).toBe('print-area');
  });

  it('switches rightPanelMode to PROPERTIES', () => {
    seedPrintAreas([]);
    store().addPrintArea(pa({ id: 'pa1' }));
    expect(store().rightPanelMode).toBe(EditMode.PROPERTIES);
  });

  it('clears triggerAddPrintArea', () => {
    seedPrintAreas([]);
    useMockupEditorStore.setState({ triggerAddPrintArea: true });
    store().addPrintArea(pa({ id: 'pa1' }));
    expect(store().triggerAddPrintArea).toBe(false);
  });
});

// ─── Z-order (US-008 ─ More menu) ─────────────────────────────────────────────

describe('bringToFront', () => {
  it('moves the item to the end of the array', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' }), pa({ id: 'c' })]);
    store().bringToFront('a');
    expect(currentPAs().map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });

  it('is a no-op when the id is not found', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' })]);
    store().bringToFront('nonexistent');
    expect(currentPAs().map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('bringForward', () => {
  it('swaps the item one position towards the front', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' }), pa({ id: 'c' })]);
    store().bringForward('a');
    expect(currentPAs().map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('is a no-op when the item is already at the front', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' })]);
    store().bringForward('b');
    expect(currentPAs().map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('sendBackward', () => {
  it('swaps the item one position towards the back', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' }), pa({ id: 'c' })]);
    store().sendBackward('b');
    expect(currentPAs().map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('is a no-op when the item is already at the back', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' })]);
    store().sendBackward('a');
    expect(currentPAs().map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('sendToBack', () => {
  it('moves the item to the start of the array', () => {
    seedPrintAreas([pa({ id: 'a' }), pa({ id: 'b' }), pa({ id: 'c' })]);
    store().sendToBack('c');
    expect(currentPAs().map((p) => p.id)).toEqual(['c', 'a', 'b']);
  });

  it('is a no-op when the id is not found', () => {
    seedPrintAreas([pa({ id: 'a' })]);
    store().sendToBack('nonexistent');
    expect(currentPAs().map((p) => p.id)).toEqual(['a']);
  });
});

// ─── Visibility & Lock (US-008) ───────────────────────────────────────────────

describe('toggleVisibility', () => {
  it('toggles the visible flag of the matching print area', () => {
    seedPrintAreas([pa({ id: 'pa1', visible: true })]);
    store().toggleVisibility('pa1');
    expect(currentPAs()[0].visible).toBe(false);
    store().toggleVisibility('pa1');
    expect(currentPAs()[0].visible).toBe(true);
  });

  it('does not affect other print areas', () => {
    seedPrintAreas([pa({ id: 'pa1', visible: true }), pa({ id: 'pa2', visible: true })]);
    store().toggleVisibility('pa1');
    expect(currentPAs()[1].visible).toBe(true);
  });
});

describe('toggleLock', () => {
  it('toggles the locked flag of the matching print area', () => {
    seedPrintAreas([pa({ id: 'pa1', locked: false })]);
    store().toggleLock('pa1');
    expect(currentPAs()[0].locked).toBe(true);
    store().toggleLock('pa1');
    expect(currentPAs()[0].locked).toBe(false);
  });
});

// ─── Undo / Redo ──────────────────────────────────────────────────────────────

describe('commitCanvas + undo/redo', () => {
  it('auto-initialises on first commit (sets baseline)', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas();
    expect(store().present).not.toBeNull();
    expect(store().baseline).not.toBeNull();
    expect(store().canUndo).toBe(false);
  });

  it('pushes a new snapshot to past on subsequent commits', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas(); // baseline
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    expect(store().past.length).toBe(1);
    expect(store().canUndo).toBe(true);
  });

  it('undo restores the previous snapshot', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas();
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    expect(currentPAs()).toHaveLength(2);

    store().undo();
    expect(currentPAs()).toHaveLength(1);
    expect(currentPAs()[0].id).toBe('pa1');
  });

  it('redo re-applies the undone snapshot', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas();
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    store().undo();
    store().redo();
    expect(currentPAs()).toHaveLength(2);
  });

  it('new action after undo clears the redo stack', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas();
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    store().undo();
    expect(store().canRedo).toBe(true);

    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa3' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    expect(store().canRedo).toBe(false);
  });

  it('undo/redo does not push a spurious auto-commit entry', () => {
    // Regression: the _isApplyingUndoRedo guard must stay set through
    // `set(applySnapshot(...))` so the module-level subscriber skips the
    // snapshot mutation that undo/redo itself triggers. If the guard resets
    // before `set()`, the subscriber fires with guard=false and pushes a
    // spurious entry, making the next undo "undo the undo".
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas(); // baseline
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    store().commitCanvas();
    expect(store().past.length).toBe(1);

    store().undo();
    // After undo, past should be 0 (we popped the only entry). If the guard
    // leaked, the subscriber would have pushed a new entry → past.length=1.
    vi.advanceTimersByTime(200);
    expect(store().past.length).toBe(0);
    expect(store().canUndo).toBe(false);
    expect(store().canRedo).toBe(true);

    // Redo should also not push a spurious entry.
    store().redo();
    vi.advanceTimersByTime(200);
    expect(store().future.length).toBe(0);
    expect(store().canRedo).toBe(false);
    expect(store().canUndo).toBe(true);
  });
});

// ─── beginMockupSwitch / endMockupSwitch ──────────────────────────────────────
// T1: switching active mockup must NOT push an undo entry, because
// activeMockupId is not part of EditorSnapshot — a spurious entry would
// make Ctrl+Z revert transforms of a different mockup.

describe('mockup switch undo isolation (T1)', () => {
  it('does not commit when snapshot fields change inside begin/endMockupSwitch', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas(); // baseline
    // Flush any pending auto-commit timer scheduled by seedPrintAreas so it
    // doesn't fire during the switch window and pollute the assertion.
    vi.advanceTimersByTime(200);
    expect(store().past.length).toBe(0);

    beginMockupSwitch();
    // Simulate the save/load that useMockupSelect performs: mutate the
    // per-mockup transform maps + active transforms (all snapshot fields).
    useMockupEditorStore.setState((s) => ({
      allMockupImageTransforms: { ...s.allMockupImageTransforms, m1: s.mockupImageTransform },
      allBackgroundTransforms: { ...s.allBackgroundTransforms, m1: s.backgroundTransform },
      mockupImageTransform: { ...s.mockupImageTransform, x: 10 },
      backgroundTransform: { ...s.backgroundTransform, opacity: 50 },
    }));
    vi.advanceTimersByTime(200);
    endMockupSwitch();

    expect(store().past.length).toBe(0);
    expect(store().canUndo).toBe(false);
  });

  it('commits normally after endMockupSwitch when a genuine edit occurs', () => {
    seedPrintAreas([pa({ id: 'pa1' })]);
    store().commitCanvas();
    vi.advanceTimersByTime(200);

    beginMockupSwitch();
    useMockupEditorStore.setState((s) => ({ mockupImageTransform: { ...s.mockupImageTransform } }));
    endMockupSwitch();

    // A genuine edit after the switch should commit and be undoable.
    store().setPrintAreas((prev) => [...prev, pa({ id: 'pa2' })]);
    vi.advanceTimersByTime(200);
    expect(store().past.length).toBe(1);
    expect(store().canUndo).toBe(true);
  });

  it('saveUndoSession + loadUndoSession isolates history per mockup', () => {
    // Mockup A: baseline + one edit → past has 1 entry.
    useMockupWorkspaceStore.setState({ activeMockupId: 'A' });
    seedPrintAreas([pa({ id: 'paA1' })]);
    store().commitCanvas();
    vi.advanceTimersByTime(200);
    store().setPrintAreas((prev) => [...prev, pa({ id: 'paA2' })]);
    vi.advanceTimersByTime(200);
    expect(store().past.length).toBe(1);

    // Save A's session, switch to B, seed B's print areas, then load a
    // fresh session for B so its baseline is anchored to B's current state.
    store().saveUndoSession('A');
    useMockupWorkspaceStore.setState({ activeMockupId: 'B' });
    beginMockupSwitch();
    useMockupEditorStore.setState({
      allPrintAreas: { ...useMockupEditorStore.getState().allPrintAreas, B: [pa({ id: 'paB1' })] },
    });
    endMockupSwitch();
    store().loadUndoSession('B');
    expect(store().past.length).toBe(0); // B is a fresh session
    store().setPrintAreas((prev) => [...prev, pa({ id: 'paB2' })]);
    vi.advanceTimersByTime(200);
    expect(store().past.length).toBe(1); // B has its own 1 entry

    // Switch back to A: its history (1 entry) must be restored, untouched by B.
    store().saveUndoSession('B');
    useMockupWorkspaceStore.setState({ activeMockupId: 'A' });
    store().loadUndoSession('A');
    expect(store().past.length).toBe(1);
    // Undo on A reverts A's edit only (paA2 removed), B unaffected.
    store().undo();
    const aPAs = useMockupEditorStore.getState().allPrintAreas.A ?? [];
    expect(aPAs.map((p) => p.id)).toEqual(['paA1']);
    // B's print areas are untouched by A's undo.
    const bPAs = useMockupEditorStore.getState().allPrintAreas.B ?? [];
    expect(bPAs.map((p) => p.id).sort()).toEqual(['paB1', 'paB2'].sort());
  });
});

// ─── replacedMockupImage clear on switch ─────────────────────────────────────
// Pre-existing bug: setActiveMockupId sets replacedMockupImage to the
// previous mockup's preview to drive a 1500ms reveal wipe, but the hook
// that clears it (useMockupRevealAnimation) is dead code — so the canvas
// kept showing the old mockup. useMockupSelect now clears it at the end
// of the switch so CenterCanvas shows the new mockup immediately.

describe('replacedMockupImage clear on switch', () => {
  it('useMockupSelect clears replacedMockupImage + revealAnimation at end', async () => {
    const { renderHook } = await import('@testing-library/react');
    const { useMockupSelect } = await import('@/hooks/mockup/useMockupSelect');
    useMockupWorkspaceStore.setState({
      selectedMockups: [
        { id: 'm1', preview: 'p1', name: 'M1' } as never,
        { id: 'm2', preview: 'p2', name: 'M2' } as never,
      ],
      activeMockupId: 'm1',
    });
    // Seed an undo session for m1 so saveUndoSession has something to save.
    useMockupEditorStore.setState({
      allPrintAreas: { m1: [pa({ id: 'pa1' })], m2: [] },
      replacedMockupImage: 'p1',
      revealAnimation: { isAnimating: true, previousImageUrl: 'p1', newImageUrl: 'p2' },
      currentMockupImageUrl: 'p1',
    });
    store().commitCanvas();
    vi.advanceTimersByTime(200);

    const { result } = renderHook(() =>
      useMockupSelect({
        swiperInstance: null,
        mockupImages: [
          { id: 'm1', src: 'p1' },
          { id: 'm2', src: 'p2' },
        ],
      }),
    );
    act(() => {
      result.current('m2');
    });

    expect(useMockupEditorStore.getState().replacedMockupImage).toBeNull();
    expect(useMockupEditorStore.getState().revealAnimation.isAnimating).toBe(false);
    expect(useMockupEditorStore.getState().currentMockupImageUrl).toBe('p2');
    // m1's session was saved (it had a baseline); m2 is fresh.
    expect(useMockupEditorStore.getState().allUndoSessions.m1).toBeDefined();
    expect(useMockupEditorStore.getState().past).toEqual([]);
    expect(useMockupEditorStore.getState().canUndo).toBe(false);
  });
});
