import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const moveLayer = vi.fn();
vi.mock('@/stores/artworkEditorStore', () => ({
  getArtworkLayerKey: (layer: { id: string }) => layer.id,
  useArtworkEditorStore: {
    getState: () => ({ moveLayer }),
  },
}));

vi.mock('@/lib/editor/loadRotateCcwKonvaIcon', () => ({
  getRotateCcwKonvaIcon: () => null,
  loadRotateCcwKonvaIcon: () => null,
}));

const dragActive = { value: false };
const justDragged = { value: false };
const groupDrag = { active: false };
vi.mock('@/components/artwork/editor/layers/text/artworkTextWarpHelpers', async () => {
  // The resize flags live on the drag-state singletons (not on the helper module),
  // so the mock reads them from the real modules — same instances the tests toggle.
  const { distortDragState } = await import('@/lib/artwork/warpText/distort/distortDragState');
  const { waveDragState } = await import('@/lib/artwork/warpText/wave/waveDragState');
  const { wrapDragState } = await import('@/lib/artwork/warpText/wrap/wrapDragState');
  return {
    WARP_BOUNDS_DEFAULT: () => ({ x: 0, y: 0 }),
    computeWarpBoundsShift: () => null,
    computeMeasuredSizeShift: () => null,
    isAnyDragActive: () =>
      dragActive.value ||
      distortDragState.resizeActive ||
      waveDragState.resizeFontSize > 0 ||
      wrapDragState.resizeActive,
    isAnyJustDragged: () => justDragged.value,
    layerGroupDragState: groupDrag,
    resetJustDragged: () => {
      justDragged.value = false;
    },
    resolveLayerPosition: () => ({ x: 0, y: 0 }),
  };
});

const { useArtworkTextWarpState } = await import(
  '@/hooks/artwork/editor/warpText/useArtworkTextWarpState'
);
const { measuredSizeCache, warpBoundsCache } = await import('@/lib/artwork/textMeasurements');
const { distortDragState } = await import('@/lib/artwork/warpText/distort/distortDragState');
const { waveDragState } = await import('@/lib/artwork/warpText/wave/waveDragState');
const { wrapDragState } = await import('@/lib/artwork/warpText/wrap/wrapDragState');
const { plainTextLayoutSignature } = await import(
  '@makeit-pod/core/artwork/layers/text/textLayoutMode'
);
const { createDefaultArtworkTextLayer } = await import(
  '@makeit-pod/core/artwork/layers/text/defaults'
);
const { createDefaultCircleWarpPayload } = await import(
  '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults'
);

type Layer = ReturnType<typeof createDefaultArtworkTextLayer>;

function makeLayer(overrides: Partial<Layer> = {}): Layer {
  const base = createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 });
  return { ...base, id: 'layer-1', ...overrides };
}

function withFontSize(layer: Layer, size: number): Layer {
  return makeLayer({ ...layer, font: { ...layer.font, size } });
}

function setup(layer: Layer) {
  return renderHook(
    ({ layer: current }: { layer: Layer }) =>
      useArtworkTextWarpState({ layoutId: 'layout-1', layer: current }),
    { initialProps: { layer } },
  );
}

beforeEach(() => {
  moveLayer.mockReset();
  dragActive.value = false;
  justDragged.value = false;
  groupDrag.active = false;
  distortDragState.resizeActive = false;
  waveDragState.resizeFontSize = 0;
  wrapDragState.resizeActive = false;
  measuredSizeCache.clear();
  warpBoundsCache.clear();
});

describe('useArtworkTextWarpState measure signature', () => {
  it('starts with no recorded signature before the first measure', () => {
    const { result } = setup(makeLayer());
    expect(result.current.measuredSignature).toBeNull();
  });

  it('records the plain-text layout signature alongside the measured size', () => {
    const layer = makeLayer();
    const { result } = setup(layer);

    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });

    expect(result.current.measuredSize).toEqual({ width: 120, height: 24 });
    expect(result.current.measuredSignature).toBe(plainTextLayoutSignature(layer));
  });

  it('keeps the previous signature when the layout changes without a new measure', () => {
    const layer = makeLayer();
    const { result, rerender } = setup(layer);

    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });

    const nextLayer = withFontSize(layer, 96);
    rerender({ layer: nextLayer });

    expect(result.current.measuredSignature).toBe(plainTextLayoutSignature(layer));
    expect(result.current.measuredSignature).not.toBe(plainTextLayoutSignature(nextLayer));
    expect(result.current.measuredSize).toEqual({ width: 120, height: 24 });
  });

  it('catches up once the measure for the new layout arrives', () => {
    const layer = makeLayer();
    const { result, rerender } = setup(layer);

    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });

    const nextLayer = withFontSize(layer, 96);
    rerender({ layer: nextLayer });
    act(() => {
      result.current.handleMeasure({ contentWidth: 400, contentHeight: 192 });
    });

    expect(result.current.measuredSignature).toBe(plainTextLayoutSignature(nextLayer));
    expect(result.current.measuredSize).toEqual({ width: 400, height: 192 });
  });

  it('is unaffected by a bounds-only change such as a resize', () => {
    const layer = makeLayer({ width: 100, height: 40 });
    const { result, rerender } = setup(layer);

    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });

    const resized = makeLayer({ ...layer, width: 340, height: 260 });
    rerender({ layer: resized });

    expect(result.current.measuredSignature).toBe(plainTextLayoutSignature(resized));
  });

  it('records no signature for warped text', () => {
    const layer = makeLayer({
      warp: { type: 'circle', payload: createDefaultCircleWarpPayload(99) },
    });
    const { result } = setup(layer);

    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });

    expect(result.current.measuredSignature).toBeNull();
    expect(result.current.measuredSize).toEqual({ width: 120, height: 24 });
  });

  it('records neither size nor signature while a drag is in flight', () => {
    const { result } = setup(makeLayer());
    const initialSize = result.current.measuredSize;

    dragActive.value = true;
    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });
    expect(result.current.measuredSignature).toBeNull();
    expect(result.current.measuredSize).toEqual(initialSize);

    dragActive.value = false;
    groupDrag.active = true;
    act(() => {
      result.current.handleMeasure({ contentWidth: 120, contentHeight: 24 });
    });
    expect(result.current.measuredSignature).toBeNull();
    expect(result.current.measuredSize).toEqual(initialSize);
  });

  it('clamps the measured size to a minimum of 1 on each axis', () => {
    const { result } = setup(makeLayer());

    act(() => {
      result.current.handleMeasure({ contentWidth: 0, contentHeight: 0 });
    });

    expect(result.current.measuredSize).toEqual({ width: 1, height: 1 });
  });
});

describe('useArtworkTextWarpState box-resize gating', () => {
  // A bounding-box resize (distort/wave/wrap in 'normal' mode) writes the store on
  // every drag move; the render node re-warps and reports measure/warp meta. Those
  // write-backs must be suppressed while the resize is in flight — otherwise the
  // eagerly-pushed bounds fight the renderer-derived bounds (float ping-pong) and
  // React dies with "Maximum update depth exceeded" (#185).
  it('ignores measure feedback while any box resize is in flight', () => {
    const layer = makeLayer();
    const { result } = setup(layer);
    const initialSize = result.current.measuredSize;

    distortDragState.resizeActive = true;
    act(() => result.current.handleMeasure({ contentWidth: 321, contentHeight: 88 }));
    expect(result.current.measuredSize).toEqual(initialSize);
    expect(result.current.measuredSignature).toBeNull();

    distortDragState.resizeActive = false;
    waveDragState.resizeFontSize = 24;
    act(() => result.current.handleMeasure({ contentWidth: 321, contentHeight: 88 }));
    expect(result.current.measuredSize).toEqual(initialSize);

    waveDragState.resizeFontSize = 0;
    wrapDragState.resizeActive = true;
    act(() => result.current.handleMeasure({ contentWidth: 321, contentHeight: 88 }));
    expect(result.current.measuredSize).toEqual(initialSize);
  });

  it('keeps warp bounds out of React state during a box resize (cache/ref only)', () => {
    const layer = makeLayer();
    const { result } = setup(layer);
    expect(result.current.warpBounds).toEqual({ x: 0, y: 0 });

    distortDragState.resizeActive = true;
    act(() =>
      result.current.handleWarpMeta({
        textArcSpan: 0,
        naturalArcSpan: 0,
        arcMidOffset: 0,
        boundsX: 12,
        boundsY: -8,
      }),
    );

    // No re-render feedback: the state stays on the eagerly-pushed value.
    expect(result.current.warpBounds).toEqual({ x: 0, y: 0 });
    // The ref/cache still track the renderer's bounds for post-resize math.
    expect(warpBoundsCache.get('layer-1')).toEqual({ x: 12, y: -8 });
  });
});
