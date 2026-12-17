import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';

const store = { resizeTextLayer: vi.fn(), updateTextWarp: vi.fn(), commitCanvas: vi.fn() };
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => store },
}));

const { clearMeshWarpMeasure, commitMeshWarp, measureMeshWarp, setMeshWarpMeasure } = await import(
  '@/lib/artwork/warpText/meshWarpMeasure'
);

const layer = {
  id: 'text-1',
  width: 100,
  height: 30,
  rotation: 15,
  warp: { type: 'distort', payload: { a: 1 } },
} as never as ArtworkTextLayer;
const warp = { type: 'distort', payload: { a: 2 } } as never as ArtworkTextLayer['warp'];

let registered: ((next: ArtworkTextLayer) => { width: number; height: number } | null) | null =
  null;
function register(measure: NonNullable<typeof registered>) {
  registered = measure;
  setMeshWarpMeasure('text-1', measure);
}

beforeEach(() => {
  store.resizeTextLayer.mockReset();
  store.updateTextWarp.mockReset();
  store.commitCanvas.mockReset();
  clearMeshWarpMeasure('text-1', registered);
  registered = null;
  distortDragState.justDragged = false;
});

describe('meshWarpMeasure', () => {
  it('measures the layer with its new warp through the registered measure', () => {
    const measure = vi.fn(() => ({ width: 120, height: 40 }));
    register(measure);

    expect(measureMeshWarp({ ...layer, warp })).toEqual({ width: 120, height: 40 });
    expect(measure).toHaveBeenCalledWith({ ...layer, warp });
  });

  it('keeps a later registration when an earlier render node clears its own', () => {
    const first = () => ({ width: 1, height: 1 });
    const second = () => ({ width: 2, height: 2 });
    setMeshWarpMeasure('text-1', first);
    register(second);

    clearMeshWarpMeasure('text-1', first);
    expect(measureMeshWarp(layer)).toEqual({ width: 2, height: 2 });
  });

  it('commits a dragged warp and its size in one write', () => {
    register(() => ({ width: 120, height: 40 }));
    distortDragState.justDragged = true;

    commitMeshWarp('layout', layer, warp);

    expect(store.resizeTextLayer).toHaveBeenCalledWith('layout', 'text-1', {
      warp,
      bounds: { width: 120, height: 40, rotation: 15 },
    });
    expect(store.updateTextWarp).not.toHaveBeenCalled();
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
  });

  it('keeps the size the user set when the warp edit is not a drag', () => {
    // A knot inserted with a click: the size only follows the measure after a drag.
    register(() => ({ width: 120, height: 40 }));

    commitMeshWarp('layout', layer, warp);

    expect(store.updateTextWarp).toHaveBeenCalledWith('layout', 'text-1', warp);
    expect(store.resizeTextLayer).not.toHaveBeenCalled();
  });

  it('writes only the warp when the size would change once stored', () => {
    // A shape laid out from the layer's width: storing 120 would measure 130.
    register((next) => ({ width: next.width + 20, height: 40 }));
    distortDragState.justDragged = true;

    commitMeshWarp('layout', layer, warp);

    expect(store.updateTextWarp).toHaveBeenCalledWith('layout', 'text-1', warp);
    expect(store.resizeTextLayer).not.toHaveBeenCalled();
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
  });

  it('writes only the warp when nothing measures the layer', () => {
    distortDragState.justDragged = true;

    commitMeshWarp('layout', layer, warp);

    expect(store.updateTextWarp).toHaveBeenCalledWith('layout', 'text-1', warp);
    expect(store.resizeTextLayer).not.toHaveBeenCalled();
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
  });
});
