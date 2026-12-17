import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

const store = {
  layoutItems: [] as ArtworkLayoutItem[],
  resizeTextLayer: vi.fn(),
  commitCanvas: vi.fn(),
};
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => store },
}));

const {
  commitTextDragPreview,
  flushTextDragPreview,
  getTextDragPreview,
  setTextDragPreview,
  subscribeTextDragPreview,
  textDragPreviewApplies,
} = await import('@/lib/artwork/warpText/textDragPreview');

/** Layout `layout` holding text layer `a` with the given warp. */
function layoutWithText(warp: ReturnType<typeof createDefaultArtworkTextLayer>['warp']) {
  const layer = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 'a',
    x: 0,
    y: 0,
    zCoordinate: 1,
    warp,
  });
  return [{ id: 'layout', layers: [layer] } as unknown as ArtworkLayoutItem];
}

const distortWarp = { type: 'distort', payload: defaultDistortPoints(200, 40) } as const;

beforeEach(() => {
  store.resizeTextLayer.mockReset();
  store.commitCanvas.mockReset();
  store.layoutItems = layoutWithText(distortWarp);
  setTextDragPreview('a', null);
  setTextDragPreview('b', null);
});

describe('textDragPreview', () => {
  it('notifies only the dragged layer', () => {
    const onA = vi.fn();
    const onB = vi.fn();
    const offA = subscribeTextDragPreview('a', onA);
    const offB = subscribeTextDragPreview('b', onB);

    setTextDragPreview('a', { bounds: { width: 10, height: 10, rotation: 5 } });
    expect(getTextDragPreview('a')).toEqual({ bounds: { width: 10, height: 10, rotation: 5 } });
    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).not.toHaveBeenCalled();

    offA();
    offB();
    setTextDragPreview('a', null);
    expect(onA).toHaveBeenCalledTimes(1);
  });

  it('does not notify when clearing a layer that has no preview', () => {
    const onA = vi.fn();
    const offA = subscribeTextDragPreview('a', onA);
    setTextDragPreview('a', null);
    expect(onA).not.toHaveBeenCalled();
    offA();
  });

  it('commits the previewed edit in one store write, then the canvas, and clears it', () => {
    const edit = { position: { x: 1, y: 2 }, font: { size: 40 } };
    setTextDragPreview('a', edit);

    commitTextDragPreview('layout', 'a');

    expect(store.resizeTextLayer).toHaveBeenCalledTimes(1);
    expect(store.resizeTextLayer).toHaveBeenCalledWith('layout', 'a', edit);
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
    expect(store.resizeTextLayer.mock.invocationCallOrder[0]).toBeLessThan(
      store.commitCanvas.mock.invocationCallOrder[0],
    );
    expect(getTextDragPreview('a')).toBeNull();
  });

  it('only commits the canvas when the drag never moved', () => {
    commitTextDragPreview('layout', 'a');
    expect(store.resizeTextLayer).not.toHaveBeenCalled();
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
  });

  it('flushes the previewed edit in one store write without committing the canvas', () => {
    const edit = { warp: distortWarp, bounds: { width: 300, height: 60, rotation: 0 } };
    setTextDragPreview('a', edit);

    flushTextDragPreview('layout', 'a');

    expect(store.resizeTextLayer).toHaveBeenCalledWith('layout', 'a', edit);
    expect(store.commitCanvas).not.toHaveBeenCalled();
    expect(getTextDragPreview('a')).toBeNull();
  });

  it('drops a previewed warp the layer no longer has', () => {
    // An undo mid-drag turned the distort text into a plain one: the undo stays.
    store.layoutItems = layoutWithText({ type: 'none', payload: null });
    setTextDragPreview('a', { warp: distortWarp, bounds: { width: 300, height: 60, rotation: 0 } });

    commitTextDragPreview('layout', 'a');

    expect(store.resizeTextLayer).not.toHaveBeenCalled();
    expect(store.commitCanvas).toHaveBeenCalledTimes(1);
    expect(getTextDragPreview('a')).toBeNull();
  });

  it('applies to a layer only while it has the previewed warp type', () => {
    const edit = { warp: distortWarp };
    const [distortText] = layoutWithText(distortWarp)[0].layers ?? [];
    const [plainText] = layoutWithText({ type: 'none', payload: null })[0].layers ?? [];

    expect(textDragPreviewApplies(distortText as never, edit)).toBe(true);
    expect(textDragPreviewApplies(plainText as never, edit)).toBe(false);
    expect(textDragPreviewApplies(plainText as never, { position: { x: 1, y: 1 } })).toBe(true);
  });
});
