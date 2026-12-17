import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();

const image = (id: string): ArtworkImageLayer => ({
  ...createDefaultArtworkImageLayer({ x: 10, y: 20, zCoordinate: 1 }),
  id,
});

function group(id: string, layers: ArtworkImageLayer[]): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 200,
    height: 200,
    naturalWidth: 200,
    naturalHeight: 200,
    zCoordinate: 2,
    rotation: 0,
    layers,
    transform: { flipX: false, flipY: false },
  };
}

function board(layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id: 'board-1',
    name: 'Board',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 600,
    height: 400,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

function layerById(id: string): ArtworkImageLayer | undefined {
  const visit = (layers: unknown[] | undefined): ArtworkImageLayer | undefined => {
    for (const layer of layers ?? []) {
      const node = layer as { id?: string; layers?: unknown[] };
      if (node.id === id) return layer as ArtworkImageLayer;
      const nested = visit(node.layers);
      if (nested) return nested;
    }
    return undefined;
  };
  return visit(store().layoutItems[0]?.layers);
}

beforeEach(() => {
  store().hydrate({
    layoutItems: [board([image('a'), group('g', [image('child')])])],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
});

describe('updateLayer', () => {
  it('applies a pure command to a top-level layer', () => {
    store().updateLayer('board-1', 'a', (layer: ArtworkImageLayer) => ({ ...layer, opacity: 40 }));

    expect(layerById('a')?.opacity).toBe(40);
  });

  it('reaches a layer nested in a group', () => {
    store().updateLayer('board-1', 'child', (layer: ArtworkImageLayer) => ({
      ...layer,
      opacity: 25,
    }));

    expect(layerById('child')?.opacity).toBe(25);
    expect(layerById('a')?.opacity).toBe(100);
  });

  it('leaves the state untouched when the command returns the same layer', () => {
    const before = store().layoutItems;

    store().updateLayer('board-1', 'a', (layer) => layer);

    expect(store().layoutItems).toBe(before);
  });

  it('leaves the state untouched for a layer that is not on the board', () => {
    const before = store().layoutItems;

    store().updateLayer('board-1', 'missing', (layer: ArtworkImageLayer) => ({
      ...layer,
      opacity: 10,
    }));

    expect(store().layoutItems).toBe(before);
  });

  it('is undone and redone like any committed edit', () => {
    store().commitCanvas();
    store().updateLayer('board-1', 'a', (layer: ArtworkImageLayer) => ({ ...layer, opacity: 40 }));
    store().commitCanvas();

    store().undo();
    expect(layerById('a')?.opacity).toBe(100);

    store().redo();
    expect(layerById('a')?.opacity).toBe(40);
  });
});
