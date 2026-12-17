import { describe, expect, it } from 'vitest';

describe('layerKinds', () => {
  // ArtworkObjectCanvasItem draws its children through the layer UI set, which lists the
  // object item itself. Loading the object item first must still give the set the item.
  it('loads when the object canvas item is imported before the layer UI set', async () => {
    const objectItem = await import(
      '@/components/artwork/editor/layers/object/ArtworkObjectCanvasItem'
    );
    const { layerUI } = await import('@/components/artwork/editor/layerKinds');
    expect(layerUI.object.CanvasItem).toBe(objectItem.default);
  });
});
