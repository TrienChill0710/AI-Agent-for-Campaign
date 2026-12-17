import { beforeEach, describe, expect, it } from 'vitest';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

const store = () => useArtworkEditorStore.getState();

function addText(layoutId = 'layout-1', x = 50, y = 50): string {
  const id = store().addTextLayer(layoutId, x, y);
  if (!id) throw new Error('failed to create text layer');
  return id;
}

function findLayer(layoutId: string, layerId: string): ArtworkTextLayer | undefined {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer) return undefined;
  return isArtworkTextLayer(layer as never) ? (layer as ArtworkTextLayer) : undefined;
}

beforeEach(() => {
  seed([
    layout({ id: 'layout-1', name: 'Layout #1', xCoordinate: 0, yCoordinate: 0 }),
    layout({ id: 'layout-2', name: 'Layout #2', xCoordinate: 600, yCoordinate: 0 }),
  ]);
});

describe('moveLayerToLayout', () => {
  it('moves the layer from source to target', () => {
    const id = addText('layout-1', 100, 100);
    store().moveLayerToLayout(id, 'layout-1', 'layout-2', 200, 200);

    expect(findLayer('layout-1', id)).toBeUndefined();
    const moved = findLayer('layout-2', id);
    expect(moved).toBeDefined();
    expect(moved?.xCoordinate).toBe(200);
    expect(moved?.yCoordinate).toBe(200);
  });

  it('clamps coords to target board bounds', () => {
    const id = addText('layout-1', 10, 10);
    store().moveLayerToLayout(id, 'layout-1', 'layout-2', -50, 99999);

    const moved = findLayer('layout-2', id);
    expect(moved?.xCoordinate).toBe(0);
    expect(moved?.yCoordinate).toBe(500);
  });

  it('preserves zCoordinate from the source layer', () => {
    const id = addText('layout-1', 10, 10);
    const original = findLayer('layout-1', id);
    store().moveLayerToLayout(id, 'layout-1', 'layout-2', 100, 100);

    const moved = findLayer('layout-2', id);
    expect(moved?.zCoordinate).toBe(original?.zCoordinate);
  });

  it('updates activeLayoutId and selectedLayoutIds to target', () => {
    const id = addText('layout-1', 10, 10);
    store().moveLayerToLayout(id, 'layout-1', 'layout-2', 100, 100);

    expect(store().activeLayoutId).toBe('layout-2');
    expect(store().selectedLayoutIds).toEqual(['layout-2']);
    expect(store().primarySelectedLayerId).toBe(id);
  });

  it('undo reverts the move, redo reapplies', () => {
    const id = addText('layout-1', 100, 100);
    store().commitCanvas();

    store().moveLayerToLayout(id, 'layout-1', 'layout-2', 200, 200);
    store().commitCanvas();

    expect(findLayer('layout-1', id)).toBeUndefined();
    expect(findLayer('layout-2', id)?.xCoordinate).toBe(200);

    store().undo();
    expect(findLayer('layout-1', id)?.xCoordinate).toBe(100);
    expect(findLayer('layout-2', id)).toBeUndefined();

    store().redo();
    expect(findLayer('layout-1', id)).toBeUndefined();
    expect(findLayer('layout-2', id)?.xCoordinate).toBe(200);
  });

  it('is a no-op when the layer does not exist in source', () => {
    const id = addText('layout-1', 10, 10);
    const before = store().layoutItems;

    store().moveLayerToLayout('nonexistent', 'layout-1', 'layout-2', 100, 100);

    expect(store().layoutItems).toBe(before);
    expect(findLayer('layout-1', id)).toBeDefined();
  });

  it('is a no-op when source or target layout does not exist', () => {
    const id = addText('layout-1', 10, 10);
    const before = store().layoutItems;

    store().moveLayerToLayout(id, 'layout-1', 'nonexistent', 100, 100);

    expect(store().layoutItems).toBe(before);
    expect(findLayer('layout-1', id)).toBeDefined();
  });
});
