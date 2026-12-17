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

function textLayerIds(layoutId: string): string[] {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  return (item?.layers ?? [])
    .filter((l) => isArtworkTextLayer(l as never))
    .map((l) => (l as ArtworkTextLayer).id);
}

function layerZCoordinates(layoutId: string): number[] {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  return (item?.layers ?? []).map((l) => (l as { zCoordinate?: number }).zCoordinate ?? 0);
}

beforeEach(() => {
  seed([
    layout({ id: 'layout-1', name: 'Layout #1', xCoordinate: 0, yCoordinate: 0 }),
    layout({ id: 'layout-2', name: 'Layout #2', xCoordinate: 600, yCoordinate: 0 }),
  ]);
});

describe('moveLayerAcrossLayouts', () => {
  it('moves the layer across layouts exactly once (regression: duplicate fix)', () => {
    const a = addText('layout-1', 10, 10);
    const b = addText('layout-1', 20, 20);

    store().moveLayerAcrossLayouts('layout-1', 'layout-2', a, 0);

    // Layer KHÔNG còn ở layout nguồn — trước fix, renumber từ sourceLayers cũ
    // (vẫn chứa layer vì removeLayerFromParentById không mutate) khiến layer
    // bị ghi LẠI ở source + thêm vào target = duplicate ở cả 2 nơi.
    expect(textLayerIds('layout-1')).toEqual([b]);
    // Target chứa layer ĐÚNG MỘT lần.
    expect(textLayerIds('layout-2')).toEqual([a]);
  });

  it('inserts at the requested target index and renumbers zCoordinates in both layouts', () => {
    const a = addText('layout-1', 10, 10);
    const b = addText('layout-1', 20, 20);
    const c = addText('layout-2', 30, 30);
    const d = addText('layout-2', 40, 40);

    store().moveLayerAcrossLayouts('layout-1', 'layout-2', b, 1);

    expect(textLayerIds('layout-2')).toEqual([c, b, d]);
    expect(layerZCoordinates('layout-2')).toEqual([1, 2, 3]);

    expect(textLayerIds('layout-1')).toEqual([a]);
    expect(layerZCoordinates('layout-1')).toEqual([1]);
  });

  it('is a no-op when source layout equals target layout', () => {
    const a = addText('layout-1');
    const before = store().layoutItems;

    store().moveLayerAcrossLayouts('layout-1', 'layout-1', a, 0);

    expect(store().layoutItems).toBe(before);
    expect(textLayerIds('layout-1')).toContain(a);
  });
});
