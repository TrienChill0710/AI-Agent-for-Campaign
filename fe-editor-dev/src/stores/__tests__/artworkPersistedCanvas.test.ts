import { beforeEach, describe, expect, it } from 'vitest';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { findLayoutContainingLayer } from '@/hooks/artwork/editor/useArtworkActiveLayout';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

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

function textLayer(id: string, x: number, y: number) {
  return { ...createDefaultArtworkTextLayer({ x, y, zCoordinate: 1 }), id };
}

function layerIds(layers: readonly ArtworkPersistedLayer[] | undefined): string[] {
  return (layers ?? []).map((layer) => ('id' in layer ? String(layer.id) : '?'));
}

function hasLayerId(
  layers: readonly ArtworkPersistedLayer[] | undefined,
  layerId: string,
): boolean {
  return layerIds(layers).includes(layerId);
}

/**
 * Snapshot as loaded from a server that persisted the virtual canvas: the
 * canvas layout carries a server-numeric id ('42'), a backgroundLayerId, a 1x1
 * rect, and holds free-floating layers.
 */
function persistedCanvasSnapshot() {
  const board = layout({
    id: '2',
    name: 'Layout #1',
    xCoordinate: 438,
    yCoordinate: 40,
    width: 4500,
    height: 5400,
  });
  const canvas = layout({
    id: '42',
    name: 'Canvas',
    isCanvas: true,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 1,
    height: 1,
    zCoordinate: 0,
    layers: [textLayer('44', 1877, -670)],
  });
  return { layoutItems: [board, canvas], activeLayoutId: '', selectedLayoutIds: [] };
}

const store = () => useArtworkEditorStore.getState();

function seed() {
  store().hydrate(persistedCanvasSnapshot());
}

describe('persisted virtual canvas — interaction integration', () => {
  beforeEach(() => seed());

  it('selects a free-floating layer and resolves its containing layout by the numeric canvas id', () => {
    store().selectLayer('42', '44', 'text');

    expect(store().activeLayoutId).toBe('42');
    expect(store().primarySelectedLayerId).toBe('44');
    expect(findLayoutContainingLayer(store().layoutItems, '44')?.id).toBe('42');
  });

  it('panel drag cycle (canvas → board → canvas) never duplicates the layer', () => {
    store().moveLayerAcrossLayouts('42', '2', '44', 0);
    store().moveLayerAcrossLayouts('2', '42', '44', 0);
    store().moveLayerAcrossLayouts('42', '2', '44', 0);

    const { layoutItems } = store();
    const board = layoutItems.find((l) => l.id === '2');
    const canvas = layoutItems.find((l) => l.id === '42');

    expect(layerIds(canvas?.layers)).toHaveLength(0);
    expect(layerIds(board?.layers)).toHaveLength(1);
    const allIds = layoutItems.flatMap((l) => layerIds(l.layers));
    expect(allIds.filter((id) => id === '44')).toHaveLength(1);
  });

  it('stage cross-layout drag honors the canvas fallback: board layer dragged outside → free-floating', () => {
    store().addLayer('2', textLayer('55', 700, 800));
    store().moveLayerToLayout('55', '2', '42', 0, -1000);

    const after = store().layoutItems;
    const board = after.find((l) => l.id === '2');
    const canvas = after.find((l) => l.id === '42');
    expect(hasLayerId(board?.layers, '55')).toBe(false);
    expect(hasLayerId(canvas?.layers, '55')).toBe(true);
    const moved = (canvas?.layers ?? []).find((l) => 'id' in l && l.id === '55') as
      | SelectableArtworkLayer
      | undefined;
    expect(moved?.yCoordinate).toBe(-1000);
  });

  it('toggleLayoutsHidden/Locked ignore the canvas layout even with a numeric id', () => {
    store().toggleLayoutsHidden(['42']);
    store().toggleLayoutsLocked(['42']);

    const canvas = store().layoutItems.find((l) => l.id === '42');
    expect(canvas?.hidden).toBe(false);
    expect(canvas?.locked).toBe(false);
  });

  it('duplicate ids across layouts make stage lookups ambiguous (documents the panel-dup hazard)', () => {
    // Simulate the damage a panel drag duplicate causes: same layer id in two layouts.
    store().addLayer('2', textLayer('44', 100, 100));

    // findLayoutContainingLayer returns the FIRST layout — the canvas copy is
    // unreachable, so clicks on it select the board copy instead.
    expect(findLayoutContainingLayer(store().layoutItems, '44')?.id).toBe('2');
  });

  it('panel drag canvas → board centers the free-floating layer in the target board', () => {
    store().moveLayerAcrossLayouts('42', '2', '44', 0);

    const { layoutItems } = store();
    const canvas = layoutItems.find((l) => l.id === '42');
    const board = layoutItems.find((l) => l.id === '2');
    if (!board) throw new Error('board 2 missing');
    expect(layerIds(canvas?.layers)).toHaveLength(0);

    const layer = (board.layers ?? []).find((l) => 'id' in l && l.id === '44') as {
      width: number;
      height: number;
      xCoordinate: number;
      yCoordinate: number;
    };
    // Canvas stores world coords; the board interprets them as board-local, so
    // the layer is centered inside the board instead of staying where it floated.
    expect(layer.xCoordinate).toBe((board.width - layer.width) / 2);
    expect(layer.yCoordinate).toBe((board.height - layer.height) / 2);
  });

  it('panel drag board → canvas converts board-local coordinates to world coordinates', () => {
    store().addLayer('2', textLayer('66', 100, 150));
    store().moveLayerAcrossLayouts('2', '42', '66', 0);

    const canvas = store().layoutItems.find((l) => l.id === '42');
    const layer = (canvas?.layers ?? []).find((l) => 'id' in l && l.id === '66') as {
      xCoordinate: number;
      yCoordinate: number;
    };
    expect(layer.xCoordinate).toBe(100 + 438); // board origin x
    expect(layer.yCoordinate).toBe(150 + 40); // board origin y
  });
});
