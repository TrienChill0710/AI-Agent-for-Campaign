import { beforeEach, describe, expect, it } from 'vitest';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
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

function textLayer(id: string, x: number, y: number, zCoordinate: number) {
  return { ...createDefaultArtworkTextLayer({ x, y, zCoordinate }), id };
}

function maskGroupLayer(id: string): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'mask',
    name: 'Mask',
    xCoordinate: 100,
    yCoordinate: 200,
    width: 120,
    height: 80,
    naturalWidth: 120,
    naturalHeight: 80,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    // layers[cuối] = mask layer gốc (đáy stack, gray pill); còn lại = các layer con bị clip
    layers: [textLayer('child-a', 20, 30, 2), textLayer('mask-base', 10, 20, 1)],
  };
}

const store = () => useArtworkEditorStore.getState();

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  store().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

beforeEach(() => {
  seed([layout({ id: 'layout-1' })]);
});

describe('artwork mask group', () => {
  it('recognizes mask groups via isLayerMaskGroup', () => {
    expect(isLayerMaskGroup(maskGroupLayer('mask-1'))).toBe(true);
    expect(isLayerMaskGroup({ ...maskGroupLayer('mask-1'), objectRole: 'group' })).toBe(false);
    expect(isLayerMaskGroup(textLayer('t1', 0, 0, 1))).toBe(false);
  });

  it('creates a mask group from a single layer via convertLayersToObject with objectRole mask', () => {
    const vectorLike = textLayer('v1', 10, 20, 1);
    seed([layout({ id: 'layout-1', layers: [vectorLike] })]);

    const maskId = store().convertLayersToObject(
      'layout-1',
      ['v1'],
      [{ ...vectorLike, xCoordinate: 0, yCoordinate: 0 }],
      10,
      20,
      120,
      80,
      'Mask',
      'mask',
    );

    const mask = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(maskId).toBe(mask.id);
    expect(mask.objectRole).toBe('mask');
    expect(isLayerMaskGroup(mask)).toBe(true);
    // Layer chuyển thành mask layer gốc (layers[0])
    expect(mask.layers).toHaveLength(1);
  });

  it('keeps the base mask layer at the bottom of the stack (R-L23)', () => {
    const mask = maskGroupLayer('mask-1');
    const extra = textLayer('extra', 300, 300, 3);
    seed([layout({ id: 'layout-1', layers: [mask, extra] })]);

    // targetIndex 0 = chèn lên đầu — mask base vẫn phải giữ vị trí đáy (cuối)
    store().moveLayerToGroup('layout-1', 'extra', 'mask-1', 0);

    const updated = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(updated.layers.map((layer) => layer.id)).toEqual(['extra', 'child-a', 'mask-base']);
  });

  it('blocks moving a mask layer into another mask group (nested mask R-L18)', () => {
    const maskA = maskGroupLayer('mask-a');
    const maskB = { ...maskGroupLayer('mask-b'), xCoordinate: 300, yCoordinate: 300 };
    seed([layout({ id: 'layout-1', layers: [maskA, maskB] })]);

    store().moveLayerToGroup('layout-1', 'mask-b', 'mask-a', 2);

    const layers = store().layoutItems[0].layers ?? [];
    expect(layers.map((layer) => ('id' in layer ? layer.id : ''))).toEqual(['mask-a', 'mask-b']);
    const maskAState = layers[0] as ArtworkObjectLayer;
    expect(maskAState.layers.map((layer) => layer.id)).toEqual(['child-a', 'mask-base']);
  });

  it('keeps the base mask layer immobile (R-L23)', () => {
    const mask = maskGroupLayer('mask-1');
    seed([layout({ id: 'layout-1', layers: [mask] })]);

    store().moveLayerToRoot('layout-1', 'mask-base', 0);
    store().moveLayerToGroup('layout-1', 'mask-base', 'mask-1', 5);

    const updated = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(updated.layers.map((layer) => layer.id)).toEqual(['child-a', 'mask-base']);
  });

  it('releases a mask group into independent sibling layers (R-L19)', () => {
    seed([layout({ id: 'layout-1', layers: [maskGroupLayer('mask-1')] })]);

    const ids = store().releaseMask('layout-1', 'mask-1');

    const layers = store().layoutItems[0].layers ?? [];
    expect(ids).toEqual(['child-a', 'mask-base']);
    expect(layers.map((layer) => ('id' in layer ? layer.id : ''))).toEqual([
      'child-a',
      'mask-base',
    ]);
    expect(store().selectedLayers.map((layer) => layer.id)).toEqual(['child-a', 'mask-base']);
    // Không còn mask group
    expect(layers.some(isArtworkObjectLayer)).toBe(false);
  });

  it('does not release a plain group', () => {
    const group = { ...maskGroupLayer('group-1'), objectRole: 'group' as const };
    seed([layout({ id: 'layout-1', layers: [group] })]);

    expect(store().releaseMask('layout-1', 'group-1')).toEqual([]);
    expect((store().layoutItems[0].layers?.[0] as ArtworkObjectLayer).objectRole).toBe('group');
  });

  it('does not ungroup a mask group', () => {
    seed([layout({ id: 'layout-1', layers: [maskGroupLayer('mask-1')] })]);

    expect(store().ungroupObjectLayer('layout-1', 'mask-1')).toEqual([]);
    expect(isLayerMaskGroup(store().layoutItems[0].layers?.[0] as ArtworkObjectLayer)).toBe(true);
  });

  it('deletes the whole mask group when the base mask layer is deleted (R-L22)', () => {
    seed([layout({ id: 'layout-1', layers: [maskGroupLayer('mask-1')] })]);

    store().removeLayer('layout-1', 'mask-base');

    expect(store().layoutItems[0].layers ?? []).toEqual([]);
  });

  it('removing a child keeps the mask group and its base mask layer intact', () => {
    const mask = maskGroupLayer('mask-1');
    seed([layout({ id: 'layout-1', layers: [mask] })]);

    store().removeLayer('layout-1', 'child-a');

    const updated = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(updated.layers.map((layer) => layer.id)).toEqual(['mask-base']);
  });

  it('undo restores a released mask group', () => {
    seed([layout({ id: 'layout-1', layers: [maskGroupLayer('mask-1')] })]);
    store().commitCanvas();

    store().releaseMask('layout-1', 'mask-1');
    store().commitCanvas();

    const rootLayers = store().layoutItems[0].layers ?? [];
    expect(rootLayers.map((layer) => ('id' in layer ? layer.id : ''))).toEqual([
      'child-a',
      'mask-base',
    ]);

    store().undo();

    const afterUndo = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    expect(isLayerMaskGroup(afterUndo)).toBe(true);
    expect(afterUndo.layers.map((layer) => layer.id)).toEqual(['child-a', 'mask-base']);
  });
});
