import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkAssetLayerReset } from '@makeit-pod/core/artwork/commands/clearArtworkAssetUsage';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const ASSET_A = 7;
const ASSET_B = 8;
const SRC_A = 'https://cdn.test/asset-7.svg';
const SRC_B = 'https://cdn.test/asset-8.svg';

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

function vector(id: string, artworkAssetId: number, src: string): ArtworkVectorLayer {
  return createDefaultArtworkVectorLayer({
    id,
    x: 10,
    y: 10,
    zCoordinate: 1,
    src,
    artworkAssetId,
    isMonochrome: true,
    config: { testedWithVector: true, name: `asset-${artworkAssetId}` },
  });
}

function groupLayer(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    name: 'Group',
    xCoordinate: 100,
    yCoordinate: 100,
    width: 120,
    height: 80,
    naturalWidth: 120,
    naturalHeight: 80,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}

const reset: ArtworkAssetLayerReset = (layer) => {
  const config = { ...(layer.config ?? {}) };
  delete config.testedWithVector;
  delete config.name;
  return { ...layer, isMonochrome: false, src: undefined, artworkAssetId: undefined, config };
};

const store = () => useArtworkEditorStore.getState();

function findVector(layoutId: string, layerId: string, groupId?: string): ArtworkVectorLayer {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layers = groupId
    ? (item?.layers?.find((l) => (l as { id?: string }).id === groupId) as ArtworkObjectLayer)
        .layers
    : item?.layers;
  const layer = layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer) throw new Error(`layer ${layerId} not found`);
  return layer as ArtworkVectorLayer;
}

beforeEach(() => {
  store().hydrate({
    layoutItems: [
      layout({
        id: 'layout-1',
        layers: [
          vector('vec-a', ASSET_A, SRC_A),
          vector('vec-b', ASSET_B, SRC_B),
          groupLayer('group-1', [vector('nested-a', ASSET_A, SRC_A)]),
        ],
      }),
      layout({ id: 'layout-2', layers: [vector('vec-a2', ASSET_A, SRC_A)] }),
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
});

describe('clearArtworkAsset', () => {
  it('resets every layer referencing the asset across layouts and groups', () => {
    store().clearArtworkAsset(ASSET_A, reset);

    for (const [layoutId, layerId, groupId] of [
      ['layout-1', 'vec-a'],
      ['layout-1', 'nested-a', 'group-1'],
      ['layout-2', 'vec-a2'],
    ] as const) {
      const layer = findVector(layoutId, layerId, groupId);
      expect(layer.src).toBeUndefined();
      expect(layer.artworkAssetId).toBeUndefined();
      expect(layer.isMonochrome).toBe(false);
      expect(layer.config).toEqual({});
    }
    expect(findVector('layout-1', 'vec-b')).toMatchObject({
      src: SRC_B,
      artworkAssetId: ASSET_B,
      isMonochrome: true,
    });
  });

  it('keeps untouched layouts and layers by reference', () => {
    const before = store().layoutItems;
    store().clearArtworkAsset(ASSET_B, reset);

    expect(store().layoutItems[1]).toBe(before[1]);
    expect(findVector('layout-1', 'vec-a')).toBe(before[0].layers?.[0]);
    expect(store().layoutItems[0].layers?.[2]).toBe(before[0].layers?.[2]);
    expect(findVector('layout-1', 'vec-b')).not.toBe(before[0].layers?.[1]);
  });

  it('purges the asset from undo history so undo cannot restore it', () => {
    store().updateLayerBounds('layout-1', 'vec-b', { xCoordinate: 50 });
    store().commitCanvas();
    store().updateLayerBounds('layout-1', 'vec-b', { xCoordinate: 90 });
    store().commitCanvas();
    store().undo();
    expect(store().past).toHaveLength(1);
    expect(store().future).toHaveLength(1);
    expect(JSON.stringify(store().past)).toContain(SRC_A);

    store().clearArtworkAsset(ASSET_A, reset);
    store().commitCanvas();

    const snapshots = [store().baseline, store().present, ...store().past, ...store().future];
    for (const snapshot of snapshots) {
      const serialized = JSON.stringify(snapshot);
      expect(serialized).not.toContain(SRC_A);
      expect(serialized).not.toContain(`"artworkAssetId":${ASSET_A}`);
      expect(serialized).toContain(SRC_B);
    }
    expect(JSON.stringify(store().pageContents)).not.toContain(SRC_A);

    store().undo();
    expect(findVector('layout-1', 'vec-a').artworkAssetId).toBeUndefined();
    store().redo();
    store().redo();
    expect(findVector('layout-1', 'vec-a').src).toBeUndefined();
    expect(findVector('layout-1', 'vec-b').src).toBe(SRC_B);
  });

  it('does not touch state when nothing references the asset', () => {
    const before = store().layoutItems;
    const baselineBefore = store().baseline;

    store().clearArtworkAsset(999, reset);

    expect(store().layoutItems).toBe(before);
    expect(store().baseline).toBe(baselineBefore);
  });
});
