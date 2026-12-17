import { beforeEach, describe, expect, it } from 'vitest';
import {
  usePerspectiveSessionStore,
  type PerspectiveSessionSnapshot,
  type PerspectivePrintAreaSnapshot,
} from '@/stores/mockup/perspectiveSessionStore';

// EDGE-CASES-transform-tools — perspective session undo/redo

const snap = (x = 0, y = 0, z = 0, fov = 0): PerspectiveSessionSnapshot => ({
  xRotate: x,
  yRotate: y,
  zRotate: z,
  fov,
});

const pa = (
  id: string,
  overrides: Partial<PerspectivePrintAreaSnapshot> = {},
): PerspectivePrintAreaSnapshot => ({
  id,
  left: 0,
  top: 0,
  width: 100,
  height: 100,
  perspective: snap(),
  ...overrides,
});

const store = () => usePerspectiveSessionStore.getState();

beforeEach(() => {
  store().clear();
});

describe('reset', () => {
  it('sets baseline and present to the initial snapshot', () => {
    store().reset(snap(10, 20));
    expect(store().baseline?.values).toEqual(snap(10, 20));
    expect(store().present?.values).toEqual(snap(10, 20));
    expect(store().canUndoPerspective).toBe(false);
  });

  it('stores the baseline print area when provided', () => {
    store().reset(snap(0), pa('pa1'));
    expect(store().baselinePrintArea?.id).toBe('pa1');
  });
});

describe('commitFromEditor', () => {
  it('pushes present to past and sets new snapshot', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15, 0));
    expect(store().present?.values).toEqual(snap(15, 0));
    expect(store().past).toHaveLength(1);
  });

  it('is a no-op when snapshot equals present', () => {
    store().reset(snap(15));
    store().commitFromEditor(snap(15));
    expect(store().past).toHaveLength(0);
  });

  it('is a no-op when present is null', () => {
    store().commitFromEditor(snap(15));
    expect(store().present).toBeNull();
  });

  it('carries the print area snapshot forward', () => {
    store().reset(snap(0), pa('pa1'));
    store().commitFromEditor(snap(10), pa('pa1', { left: 50 }));
    expect(store().present?.printArea?.left).toBe(50);
  });
});

describe('undo', () => {
  it('returns null when nothing to undo', () => {
    store().reset(snap(0));
    expect(store().undo()).toBeNull();
  });

  it('reverts to the previous snapshot', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().commitFromEditor(snap(30));
    store().undo();
    expect(store().present?.values).toEqual(snap(15));
    store().undo();
    expect(store().present?.values).toEqual(snap(0));
    expect(store().undo()).toBeNull();
  });
});

describe('redo', () => {
  it('returns null when nothing to redo', () => {
    store().reset(snap(0));
    expect(store().redo()).toBeNull();
  });

  it('re-applies an undone snapshot', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().undo();
    store().redo();
    expect(store().present?.values).toEqual(snap(15));
  });
});

describe('clear', () => {
  it('resets all state', () => {
    store().reset(snap(0));
    store().commitFromEditor(snap(15));
    store().clear();
    expect(store().baseline).toBeNull();
    expect(store().present).toBeNull();
    expect(store().past).toEqual([]);
    expect(store().future).toEqual([]);
  });
});
