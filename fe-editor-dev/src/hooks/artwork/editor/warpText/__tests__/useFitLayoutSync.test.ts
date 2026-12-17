import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const updateTextBounds = vi.fn();
vi.mock('@/stores/artworkEditorStore', () => ({
  // History handling is covered by textRemeasureUndoHistory.test.ts.
  applyLayoutCorrection: (mutate: () => void) => mutate(),
  useArtworkEditorStore: {
    getState: () => ({ updateTextBounds }),
  },
}));

const dragActive = { value: false };
const justDragged = { value: false };
vi.mock('@/components/artwork/editor/layers/text/artworkTextWarpHelpers', () => ({
  isAnyDragActive: () => dragActive.value,
  isAnyJustDragged: () => justDragged.value,
  resetJustDragged: () => {
    justDragged.value = false;
  },
}));

const { useFitLayoutSync } = await import('@/hooks/artwork/editor/warpText/useFitLayoutSync');

type LayerOverrides = {
  mode?: 'fit-width-box' | 'scale-text';
  width?: number;
  height?: number;
  rotation?: number;
  warpType?: 'none' | 'circle';
};

function makeLayer(o: LayerOverrides = {}) {
  return {
    id: 'layer-1',
    width: o.width ?? 100,
    height: o.height ?? 50,
    rotation: o.rotation ?? 0,
    layout: { mode: o.mode ?? 'fit-width-box' },
    warp: { type: o.warpType ?? 'none' },
  } as never;
}

type HookProps = {
  measuredSize: { width: number; height: number };
  renderNonce: number;
  isMeasureStale?: boolean;
  isMeshMeasureStale?: boolean;
  layer?: ReturnType<typeof makeLayer>;
};

function setup(args: {
  layer: ReturnType<typeof makeLayer>;
  isMeshWarp?: boolean;
  measuredSize: { width: number; height: number };
  isResizing?: boolean;
  isMeasureStale?: boolean;
}) {
  const isResizingRef = { current: args.isResizing ?? false };
  return renderHook<void, HookProps>(
    ({ measuredSize, renderNonce, isMeasureStale, isMeshMeasureStale, layer = args.layer }) =>
      useFitLayoutSync({
        layoutId: 'layout-1',
        layer,
        isMeshWarp: args.isMeshWarp ?? false,
        measuredSize,
        isResizingRef,
        renderNonce,
        isMeasureStale,
        isMeshMeasureStale,
      }),
    {
      initialProps: {
        measuredSize: args.measuredSize,
        renderNonce: 0,
        isMeasureStale: args.isMeasureStale ?? false,
      },
    },
  );
}

beforeEach(() => {
  updateTextBounds.mockReset();
  dragActive.value = false;
  justDragged.value = false;
});

describe('useFitLayoutSync', () => {
  it('fit-width syncs only height, never the width, from the measure', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100 }),
      measuredSize: { width: 200, height: 80 },
    });
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 100,
      height: 80,
      rotation: 0,
    });
  });

  it('fit-width keeps the stored width even when the measure is far wider', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100 }),
      measuredSize: { width: 999, height: 80 },
    });
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 100,
      height: 80,
      rotation: 0,
    });
  });

  it('does not write when bounds already match the measure', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100, height: 80 }),
      measuredSize: { width: 200, height: 80 },
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('syncs both axes (rounded) for mesh warps after handle drag commit', () => {
    // Mesh warp sync only fires after a knot drag commit (justDragged true).
    const { rerender } = setup({
      layer: makeLayer({ mode: 'scale-text', width: 100, height: 50 }),
      isMeshWarp: true,
      measuredSize: { width: 200.4, height: 80.6 },
    });
    // Simulate drag active then drag end (justDragged flips true).
    dragActive.value = true;
    justDragged.value = true;
    rerender({
      measuredSize: { width: 200.4, height: 80.6 },
      renderNonce: 1,
      isMeasureStale: false,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
    // Drag ends — justDragged true, drag active false → sync runs.
    dragActive.value = false;
    rerender({
      measuredSize: { width: 200.4, height: 80.6 },
      renderNonce: 2,
      isMeasureStale: false,
    });
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 200,
      height: 81,
      rotation: 0,
    });
  });

  it('defers the mesh sync while a handle drag is in progress, then writes on commit', () => {
    const { rerender } = setup({
      layer: makeLayer({ mode: 'scale-text', width: 100, height: 50 }),
      isMeshWarp: true,
      measuredSize: { width: 200.4, height: 80.6 },
    });
    // While drag active — no sync.
    dragActive.value = true;
    rerender({
      measuredSize: { width: 200.4, height: 80.6 },
      renderNonce: 1,
      isMeasureStale: false,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
    // Drag ends — justDragged true, drag inactive → sync runs once.
    dragActive.value = false;
    justDragged.value = true;
    rerender({
      measuredSize: { width: 200.4, height: 80.6 },
      renderNonce: 2,
      isMeasureStale: false,
    });
    expect(updateTextBounds).toHaveBeenCalledTimes(1);
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 200,
      height: 81,
      rotation: 0,
    });
  });

  it('waits for the measure of a committed mesh warp, not the previous warp size', () => {
    // A knot drag's commit stores the new warp with its size (300 × 90) before the render
    // node measures it: the measure still held is the previous warp's (200 × 81).
    const { rerender } = setup({
      layer: makeLayer({ mode: 'scale-text', width: 200, height: 81 }),
      isMeshWarp: true,
      measuredSize: { width: 200, height: 81 },
    });
    justDragged.value = true;
    const committed = makeLayer({ mode: 'scale-text', width: 300, height: 90 });
    rerender({
      measuredSize: { width: 200, height: 81 },
      renderNonce: 0,
      isMeshMeasureStale: true,
      layer: committed,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
    expect(justDragged.value).toBe(true);

    // The new warp measured: it matches what the commit stored, nothing to write.
    rerender({
      measuredSize: { width: 300, height: 90 },
      renderNonce: 0,
      isMeshMeasureStale: false,
      layer: committed,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
    expect(justDragged.value).toBe(false);
  });

  it('does not write for a mesh warp already matching the rounded measure', () => {
    setup({
      layer: makeLayer({ mode: 'scale-text', width: 200, height: 81 }),
      isMeshWarp: true,
      measuredSize: { width: 200.4, height: 80.6 },
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('opts out for circle warp (its bounds are owned by the resize handlers)', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', warpType: 'circle' }),
      measuredSize: { width: 200, height: 80 },
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('opts out for non-fitting modes (scale-text)', () => {
    setup({ layer: makeLayer({ mode: 'scale-text' }), measuredSize: { width: 200, height: 80 } });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('bails while actively resizing', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box' }),
      measuredSize: { width: 200, height: 80 },
      isResizing: true,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('does not write a stale fit-width measure back into the store', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100, height: 300 }),
      measuredSize: { width: 200, height: 24 },
      isMeasureStale: true,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();
  });

  it('writes the fit-width height once the measure catches up with the layout', () => {
    const { rerender } = setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100, height: 300 }),
      measuredSize: { width: 200, height: 24 },
      isMeasureStale: true,
    });
    expect(updateTextBounds).not.toHaveBeenCalled();

    rerender({
      measuredSize: { width: 200, height: 96 },
      renderNonce: 1,
      isMeasureStale: false,
    });
    expect(updateTextBounds).toHaveBeenCalledTimes(1);
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 100,
      height: 96,
      rotation: 0,
    });
  });

  it('keeps syncing mesh warps regardless of the plain-text stale flag', () => {
    const { rerender } = setup({
      layer: makeLayer({ mode: 'scale-text', width: 100, height: 50 }),
      isMeshWarp: true,
      measuredSize: { width: 200.4, height: 80.6 },
      isMeasureStale: true,
    });
    dragActive.value = false;
    justDragged.value = true;
    rerender({
      measuredSize: { width: 200.4, height: 80.6 },
      renderNonce: 1,
      isMeasureStale: true,
    });
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 200,
      height: 81,
      rotation: 0,
    });
  });

  it('clamps the measured height to a minimum of 1', () => {
    setup({
      layer: makeLayer({ mode: 'fit-width-box', width: 100 }),
      measuredSize: { width: 0, height: 0 },
    });
    expect(updateTextBounds).toHaveBeenCalledWith('layout-1', 'layer-1', {
      width: 100,
      height: 1,
      rotation: 0,
    });
  });
});
