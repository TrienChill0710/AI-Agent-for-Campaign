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
    ownerId: 'a',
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

/**
 * User repro (2026-09-22): duplicate a starmap, drag it to another layout,
 * duplicate the bottom layer, delete the duplicate, save → payload must keep
 * layer server ids unique.
 */
describe('drag + duplicate + delete + save keeps ids unique', () => {
  it('variant B: drag original starmap to other layout, then duplicate bottom layer there', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        { ...layout({ id: '57', name: 'Layout #1' }), layers: [original] },
        layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }),
      ],
      '57',
    );

    // 1. duplicate 1 cái starmap
    const cloneId = store().duplicateLayer('57', original.id);
    expect(cloneId).not.toBeNull();
    expect(cloneId).not.toBe(original.id);

    // 2. kéo starmap sang layout khác (canvas drag → moveLayerToLayout)
    store().moveLayerToLayout(original.id, '57', '62', 150, 80);

    const layoutA = store().layoutItems.find((i) => i.id === '57');
    const layoutB = store().layoutItems.find((i) => i.id === '62');
    expect(layoutA?.layers ?? []).toHaveLength(1); // only the clone remains
    expect(layoutB?.layers ?? []).toHaveLength(1); // original moved over

    // 3. duplicate cái layer đáy (bottom layer of the target layout = the original)
    const bottomId = (layoutB?.layers?.[0] as { id: string }).id;
    expect(bottomId).toBe(original.id);
    const dupId = store().duplicateLayer('62', bottomId);
    expect(dupId).not.toBeNull();
    expect(dupId).not.toBe(bottomId);
    if (!dupId) throw new Error('duplicate failed');

    // 4. xoá cái layer duplicate đi
    store().removeLayer('62', dupId);

    // 5. save payload
    const ids = payloadLayerIds(
      snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID),
    );
    expect(ids.filter((id) => id === 90)).toHaveLength(1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('variant A: duplicate starmap, drag the CLONE, duplicate bottom, delete dup, save', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        { ...layout({ id: '57', name: 'Layout #1' }), layers: [original] },
        layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }),
      ],
      '57',
    );

    const cloneId = store().duplicateLayer('57', original.id);
    if (!cloneId) throw new Error('duplicate failed');
    store().moveLayerAcrossLayouts('57', '62', cloneId, 0);

    const dupId = store().duplicateLayer('62', cloneId);
    if (!dupId) throw new Error('duplicate failed');
    store().removeLayer('62', dupId);

    const ids = payloadLayerIds(
      snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID),
    );
    expect(ids.filter((id) => id === 90)).toHaveLength(1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('delete the WRONG layer (the original persisted starmap) before saving', () => {
    const original = persistedStarMap('starmap-90', 90);
    seed(
      [
        { ...layout({ id: '57', name: 'Layout #1' }), layers: [original] },
        layout({ id: '62', name: 'Layout #2', xCoordinate: 700 }),
      ],
      '57',
    );

    store().duplicateLayer('57', original.id);
    // "xoá cái layer duplicate" — user picks the original-by-mistake (top row)
    store().removeLayer('57', original.id);

    const ids = payloadLayerIds(
      snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID),
    );
    // no layer may claim serverId 90 anymore — the clone must not have inherited it
    expect(ids.filter((id) => id === 90)).toHaveLength(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('saves a layer dragged out of the canvas as new when the canvas is left empty', () => {
    const original = persistedStarMap('starmap-91', 91);
    seed(
      [
        layout({ id: '57', name: 'Layout #1' }),
        { ...layout({ id: 'canvas', name: 'Canvas', isCanvas: true }), layers: [original] },
      ],
      '57',
    );

    store().moveLayerToLayout(original.id, 'canvas', '57', 150, 80);

    const dto = snapshotToUpdateDto(artworkLayerSet, readArtworkSnapshot(), 'A', TEST_PAGE_ID);
    expect((dto.layouts ?? []).some((l) => l.name === 'Canvas')).toBe(false);
    expect(payloadLayerIds(dto)).not.toContain(91);
    const moved = store().layoutItems.find((i) => i.id === '57')?.layers?.[0] as { id: string };
    expect(moved.id).toBe(original.id);
  });
});
