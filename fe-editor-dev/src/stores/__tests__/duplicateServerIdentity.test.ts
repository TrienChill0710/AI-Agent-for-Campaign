import { beforeEach, describe, expect, it } from 'vitest';
import { readArtworkSnapshot } from '@/lib/artwork/artworkDraftStorage';
import { snapshotToUpdateDto } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const TEST_PAGE_ID = 1;

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 600,
    height: 400,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

/** A starmap that round-tripped from the server: carries a numeric serverId. */
function persistedStarMap(id: string, serverId: number) {
  return {
    ...createDefaultArtworkStarMapLayer({ x: 200, y: 100, zCoordinate: 1 }),
    id,
    serverId,
    ownerType: 'LAYOUT',
    ownerId: '62',
    createdAt: '2026-09-22T04:54:53.000Z',
    updatedAt: '2026-09-22T08:39:45.000Z',
  };
}

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

/** All persisted layer ids across the whole update payload (backgrounds included). */
function payloadLayerIds(dto: ReturnType<typeof snapshotToUpdateDto>): number[] {
  return (dto.layouts ?? []).flatMap((l) =>
    (l.layers ?? []).map((layer) => layer.id).filter((id) => id !== undefined),
  ) as number[];
}

const store = () => useArtworkEditorStore.getState();

beforeEach(() => {
  seed([
    layout({ id: '57', name: 'Layout #1' }),
    layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }),
  ]);
});

describe('duplicateLayer on a persisted layer', () => {
  it('drops server identity on the clone so the update payload has no duplicate layer id', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        layout({ id: '57', name: 'Layout #1' }),
        { ...layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }), layers: [original] },
      ],
      '62',
    );

    const cloneId = store().duplicateLayer('62', original.id);
    expect(cloneId).not.toBeNull();
    expect(cloneId).not.toBe(original.id);

    // Regression: both the original and the clone used to keep serverId 90,
    // so the payload contained two layers with id 90 and the backend rejected
    // the update (e.g. "Layer 90 not found"). Only the original may carry 90.
    const persistableLayerIds = payloadLayerIds(
      snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID),
    );
    expect(persistableLayerIds.filter((id) => id === 90)).toHaveLength(1);
  });

  it('clone itself carries no serverId/owner/audit metadata', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        layout({ id: '57', name: 'Layout #1' }),
        { ...layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }), layers: [original] },
      ],
      '62',
    );

    const cloneId = store().duplicateLayer('62', original.id);
    expect(cloneId).not.toBeNull();

    const item = store().layoutItems.find((i) => i.id === '62');
    const clone = item?.layers?.find((l) => (l as { id: string }).id === cloneId) as {
      serverId?: number;
      ownerType?: string;
      ownerId?: string | number;
      createdAt?: string;
      updatedAt?: string;
    };
    expect(clone.serverId).toBeUndefined();
    expect(clone.ownerType).toBeUndefined();
    expect(clone.ownerId).toBeUndefined();
    expect(clone.createdAt).toBeUndefined();
    expect(clone.updatedAt).toBeUndefined();
  });
});

describe('duplicateLayouts on a layout with persisted layers', () => {
  it('cloned layout drops layer server ids — payload ids stay unique', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        { ...layout({ id: '57', name: 'Layout #1' }) },
        {
          ...layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }),
          layers: [original],
        },
      ],
      '62',
    );

    const [cloneLayoutId] = store().duplicateLayouts(['62']);
    expect(cloneLayoutId).toBeDefined();
    expect(cloneLayoutId).not.toBe('62');

    // The clone owns fresh content-layer entities.
    const cloneItem = store().layoutItems.find((i) => i.id === cloneLayoutId);
    const cloneLayer = cloneItem?.layers?.find((l) => (l as { id: string }).id !== original.id);
    expect((cloneLayer as { serverId?: number } | undefined)?.serverId).toBeUndefined();

    // Only the original layout may keep the starmap id 90.
    const persistableLayerIds = payloadLayerIds(
      snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID),
    );
    expect(persistableLayerIds.filter((id) => id === 90)).toHaveLength(1);
  });
});
