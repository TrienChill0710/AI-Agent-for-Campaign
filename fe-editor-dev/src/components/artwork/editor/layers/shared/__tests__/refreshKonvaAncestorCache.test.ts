import { describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';
import { refreshKonvaAncestorCache } from '../refreshKonvaAncestorCache';

function fakeNode(cached: boolean, parent: unknown, pixelRatio?: number) {
  const batchDraw = vi.fn();
  const node = {
    isCached: () => cached,
    getParent: () => parent,
    cache: vi.fn(),
    getLayer: () => ({ batchDraw }),
    _getCanvasCache: () =>
      pixelRatio == null ? undefined : { scene: { getPixelRatio: () => pixelRatio } },
  };
  return { node: node as unknown as Konva.Node, cache: node.cache, batchDraw };
}

describe('refreshKonvaAncestorCache', () => {
  it('re-bakes the nearest cached ancestor at its existing pixel ratio', () => {
    const group = fakeNode(true, null, 2);
    const shape = fakeNode(false, group.node);
    refreshKonvaAncestorCache(shape.node);
    expect(group.cache).toHaveBeenCalledWith({ pixelRatio: 2 });
    expect(group.batchDraw).toHaveBeenCalled();
  });

  it('is a no-op when nothing above is cached', () => {
    const group = fakeNode(false, null);
    const shape = fakeNode(false, group.node);
    refreshKonvaAncestorCache(shape.node);
    expect(group.cache).not.toHaveBeenCalled();
  });
});
