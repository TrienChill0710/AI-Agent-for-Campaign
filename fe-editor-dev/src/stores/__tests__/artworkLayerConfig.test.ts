import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const store = () => useArtworkEditorStore.getState();

function image(id: string, config?: Record<string, unknown>): ArtworkImageLayer {
  return { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }), id, config };
}

function text(id: string, config?: Record<string, unknown>): ArtworkTextLayer {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id, config };
}

function group(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    name: 'Group',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 100,
    naturalWidth: 100,
    naturalHeight: 100,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}

const DYNAMIC_OFF = { dynamic: true, allowUpload: false, selectedCollections: [11, 12] };
const DYNAMIC_ON = { dynamic: true, allowUpload: true, selectedCollections: [11, 12] };

function configIn(layoutItems: ArtworkLayoutItem[], layoutId: string, layerId: string) {
  const layer = findLayerInLayout(artworkLayerSet, layoutItems, layoutId, layerId) as {
    config?: Record<string, unknown>;
  } | null;
  return layer?.config;
}

const liveConfig = (layerId: string) => configIn(store().layoutItems, 'board-1', layerId);

function seed(): void {
  store().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [
          layout({
            id: 'board-1',
            layers: [
              image('img', DYNAMIC_ON),
              text('txt', { allowPersonalize: true }),
              group('grp', [image('nested', DYNAMIC_OFF)]),
            ],
          }),
        ],
      },
      {
        id: 2,
        name: 'Page 2',
        sortOrder: 1,
        layoutItems: [layout({ id: 'board-2', layers: [image('img-2', DYNAMIC_OFF)] })],
      },
    ],
  });
}

/** One real edit on the active board, recorded as a history entry. */
function editBoard(x: number): void {
  store().moveLayout('board-1', x, 0);
  store().commitCanvas();
}

beforeEach(() => {
  vi.useFakeTimers();
  seed();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('updateLayerConfig', () => {
  it('merges the patch into the layer config and marks the active page dirty', () => {
    store().updateLayerConfig('board-1', 'img', { allowUpload: false });

    expect(liveConfig('img')).toEqual({ ...DYNAMIC_ON, allowUpload: false });
    expect(liveConfig('txt')).toEqual({ allowPersonalize: true });
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('patches a layer nested in a group', () => {
    store().updateLayerConfig('board-1', 'nested', { allowUpload: true });
    expect(liveConfig('nested')).toEqual({ ...DYNAMIC_OFF, allowUpload: true });
  });

  it('never records an undo step, even after the auto-commit debounce', () => {
    editBoard(10);
    const pastBefore = store().past.length;

    store().updateLayerConfig('board-1', 'img', { allowUpload: false });
    vi.advanceTimersByTime(500);
    store().commitCanvas();

    expect(store().past).toHaveLength(pastBefore);
    expect(store().present?.layoutItems).toBe(store().layoutItems);
    expect(store().future).toHaveLength(0);
  });

  it('rewrites the past and future so undo/redo keep the patched config', () => {
    editBoard(10);
    editBoard(20);
    store().undo();

    store().updateLayerConfig('board-1', 'img', { allowUpload: false });

    for (const snapshot of [
      store().baseline,
      store().present,
      ...store().past,
      ...store().future,
    ]) {
      expect(configIn(snapshot?.layoutItems ?? [], 'board-1', 'img')).toMatchObject({
        allowUpload: false,
      });
    }
    store().undo();
    expect(liveConfig('img')).toMatchObject({ allowUpload: false });
    store().redo();
    store().redo();
    expect(liveConfig('img')).toMatchObject({ allowUpload: false });
    expect(store().layoutItems[0].xCoordinate).toBe(20);
  });

  it('is a no-op for an unknown layer', () => {
    const before = store().layoutItems;
    store().updateLayerConfig('board-1', 'missing', { allowUpload: false });

    expect(store().layoutItems).toBe(before);
    expect(store().dirtyPageIds).toEqual([]);
  });
});

describe('resetPersonalizeConfigs', () => {
  it('resets settings under a switched-off toggle on the live page without marking it dirty', () => {
    store().updateLayerConfig('board-1', 'img', { allowUpload: false });
    store().clearDirtyPages([1]);

    store().resetPersonalizeConfigs();

    expect(liveConfig('img')).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [],
    });
    expect(liveConfig('nested')).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [],
    });
    expect(liveConfig('txt')).toEqual({ allowPersonalize: true });
    expect(store().dirtyPageIds).toEqual([]);
  });

  it('resets the inactive pages too', () => {
    store().resetPersonalizeConfigs();

    expect(configIn(store().pageContents[2] ?? [], 'board-2', 'img-2')).toEqual({
      dynamic: true,
      allowUpload: false,
      selectedCollections: [],
    });
  });

  it('keeps every reference when nothing needs a reset', () => {
    store().resetPersonalizeConfigs();
    const before = store().layoutItems;
    const pagesBefore = store().pageContents;
    const presentBefore = store().present;

    store().resetPersonalizeConfigs();

    expect(store().layoutItems).toBe(before);
    expect(store().pageContents).toBe(pagesBefore);
    expect(store().present).toBe(presentBefore);
  });

  it('purges the cleared settings from the live history so undo cannot restore them', () => {
    editBoard(10);
    store().updateLayerConfig('board-1', 'img', { allowUpload: false });
    editBoard(20);

    store().resetPersonalizeConfigs();
    store().undo();
    store().undo();

    expect(store().layoutItems[0].xCoordinate).toBe(0);
    expect(liveConfig('img')).toMatchObject({ selectedCollections: [] });
    expect(store().past).toHaveLength(0);
  });

  it('purges the parked history of an inactive page', () => {
    store().updateLayerConfig('board-1', 'img', { allowUpload: false });
    editBoard(10);
    store().switchPage(2);

    store().resetPersonalizeConfigs();
    store().switchPage(1);
    store().undo();

    expect(store().layoutItems[0].xCoordinate).toBe(0);
    expect(liveConfig('img')).toMatchObject({ selectedCollections: [] });
  });
});
