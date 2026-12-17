import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTextResize } from '@makeit-pod/core/artwork/layers/text/commands';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';
import { getTextDragPreview } from '@/lib/artwork/warpText/textDragPreview';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

// Box resize of a distort text through the real mesh resize: the store is written once,
// on resize end. A write on every move re-rendered the whole editor each time.

const PAD = 8;
const START_W = 200;
const START_H = 40;

const store = () => useArtworkEditorStore.getState();
const textLayer = () =>
  (store().layoutItems[0].layers ?? [])[0] as ReturnType<typeof createDefaultArtworkTextLayer>;

function seed() {
  const base = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 't1',
    x: 50,
    y: 60,
    zCoordinate: 1,
    warp: { type: 'distort', payload: defaultDistortPoints(START_W, 40) },
  });
  const item: ArtworkLayoutItem = {
    id: 'lay1',
    name: 'lay1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [{ ...base, width: START_W, height: START_H }],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
}

/** The layer as the canvas item hands it over: the store layer with the resize preview on top. */
function shownLayer() {
  const preview = getTextDragPreview('t1');
  return preview ? applyTextResize(textLayer(), preview) : textLayer();
}

function setup({
  onSelect = () => {},
  onDragStateChange = () => {},
}: {
  onSelect?: (layerId: string, isShift: boolean) => void;
  onDragStateChange?: (isDragging: boolean) => void;
} = {}) {
  return renderHook(() =>
    useArtworkTextResize({
      layoutId: 'lay1',
      layer: shownLayer(),
      isDistortWarp: shownLayer().warp.type === 'distort',
      isWaveWarp: false,
      isWrapWarp: false,
      isMeshWarp: true,
      padLeft: PAD,
      padRight: PAD,
      padTop: PAD,
      padBottom: PAD,
      warpBoundsRef: { current: { x: 0, y: 0 } },
      measuredSizeRef: { current: { width: START_W, height: START_H } },
      setWarpBounds: () => {},
      setMeasuredSize: () => {},
      bumpRender: () => {},
      onSelect,
      onDragStateChange,
    }),
  );
}

/** Counts the store writes that change the layouts (each one re-renders the editor). */
function countLayoutWrites() {
  let writes = 0;
  const unsubscribe = useArtworkEditorStore.subscribe((state, prev) => {
    if (state.layoutItems !== prev.layoutItems) writes++;
  });
  return { writes: () => writes, unsubscribe };
}

/** Drags the bottom-right corner in five moves, to 300 × 60 (× 1.5), then waits
 *  for the rAF-batched geometry flush (production coalesces per-frame moves). */
async function resizeTo300(
  handleResize: ReturnType<typeof setup>['result']['current']['handleResize'],
) {
  for (let step = 1; step <= 5; step++) {
    act(() =>
      handleResize(
        START_W + 20 * step + 2 * PAD,
        START_H + 4 * step + 2 * PAD,
        0,
        0,
        'bottom-right',
      ),
    );
  }
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
}

beforeEach(seed);

describe('useArtworkTextResize — mesh warp box resize', () => {
  it('does not write the store while the box is resized', async () => {
    const { result } = setup();
    act(() => result.current.handleTransformStart());

    const counter = countLayoutWrites();
    await resizeTo300(result.current.handleResize);
    counter.unsubscribe();

    expect(counter.writes()).toBe(0);
  });

  it('writes the resized layer once, on resize end', async () => {
    const { result } = setup();
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    const counter = countLayoutWrites();
    act(() => result.current.handleTransformEnd());
    counter.unsubscribe();

    expect(counter.writes()).toBe(1);
    // Scaled from the start by the larger axis change (width 200 → 300, × 1.5).
    expect(textLayer().width).toBeCloseTo(START_W * 1.5);
    expect(textLayer().height).toBeCloseTo(START_H * 1.5);
  });

  it('shows the resized layer while the box is resized', async () => {
    const { result } = setup();
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    const preview = getTextDragPreview('t1');
    if (!preview) throw new Error('no resize preview');
    expect(applyTextResize(textLayer(), preview).width).toBeCloseTo(START_W * 1.5);
  });

  it('ends the resize as one undo step and drops the preview', async () => {
    const { result } = setup();
    const pastBefore = store().past.length;
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    act(() => result.current.handleTransformEnd());

    expect(store().past.length).toBe(pastBefore + 1);
    expect(getTextDragPreview('t1')).toBeNull();
  });

  it('keeps a resize cut off mid-drag without selecting the layer again', async () => {
    // The selection chrome unmounts mid-drag (Escape, select all…): no drag end fires.
    const onSelect = vi.fn();
    const { result } = setup({ onSelect });
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    const counter = countLayoutWrites();
    act(() => result.current.handleTransformInterrupt());
    counter.unsubscribe();

    expect(counter.writes()).toBe(1);
    expect(textLayer().width).toBeCloseTo(START_W * 1.5);
    expect(getTextDragPreview('t1')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('keeps the resize when the layer unmounts mid-drag', async () => {
    const { result, unmount } = setup();
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    unmount();

    expect(textLayer().width).toBeCloseTo(START_W * 1.5);
    expect(getTextDragPreview('t1')).toBeNull();
  });

  it('drops the preview when the warp is removed mid-resize', async () => {
    const { result, rerender } = setup();
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    act(() => store().updateTextWarp('lay1', 't1', { type: 'none', payload: null }));
    rerender();
    act(() => result.current.handleTransformEnd());

    expect(getTextDragPreview('t1')).toBeNull();
    expect(textLayer().warp.type).toBe('none');
    expect(textLayer().width).toBe(START_W);
  });

  it('keeps an undo that changes the warp type mid-resize', async () => {
    // History: wave, then distort. The resize starts on the distort text.
    const distort = textLayer().warp;
    store().updateTextWarp('lay1', 't1', { type: 'wave', payload: createDefaultWaveWarpPayload() });
    store().commitCanvas();
    store().updateTextWarp('lay1', 't1', distort);
    store().commitCanvas();
    const { result, rerender } = setup();
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    act(() => {
      store().undo();
    });
    rerender();
    act(() => result.current.handleTransformEnd());

    expect(textLayer().warp.type).toBe('wave');
    expect(store().canRedo).toBe(true);
    expect(getTextDragPreview('t1')).toBeNull();
  });

  it('resets the resize state when the resize is cut off', async () => {
    const onDragStateChange = vi.fn();
    const { result } = setup({ onDragStateChange });
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    act(() => result.current.handleTransformInterrupt());

    expect(onDragStateChange).toHaveBeenLastCalledWith(false);
    expect(distortDragState.resizeActive).toBe(false);
    expect(distortDragState.resizeLayerId).toBeNull();
    expect(distortDragState.resizeGeometry).toBeNull();
    expect(result.current.isResizingRef.current).toBe(false);
  });

  it('ignores a cut-off when no resize is active', async () => {
    const onDragStateChange = vi.fn();
    const { result } = setup({ onDragStateChange });
    const pastBefore = store().past.length;

    const counter = countLayoutWrites();
    act(() => result.current.handleTransformInterrupt());
    counter.unsubscribe();

    expect(counter.writes()).toBe(0);
    expect(store().past.length).toBe(pastBefore);
    expect(onDragStateChange).not.toHaveBeenCalled();
  });

  it('commits once when the chrome and then the layer cut the same resize off', async () => {
    const { result, unmount } = setup();
    const pastBefore = store().past.length;
    act(() => result.current.handleTransformStart());
    await resizeTo300(result.current.handleResize);

    const counter = countLayoutWrites();
    act(() => result.current.handleTransformInterrupt());
    unmount();
    counter.unsubscribe();

    expect(counter.writes()).toBe(1);
    expect(store().past.length).toBe(pastBefore + 1);
  });
});
