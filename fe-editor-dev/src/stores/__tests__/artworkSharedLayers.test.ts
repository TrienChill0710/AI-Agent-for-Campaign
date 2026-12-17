import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { readSharedLayerFields } from '@makeit-pod/core/artwork/model/sharedLayer';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();

type Shared = { sharedLayerId?: string; isSharedLayer?: boolean };

function text(id: string, extra: Shared & { config?: Record<string, unknown> } = {}) {
  return {
    ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }),
    id,
    ...extra,
  } as ArtworkTextLayer;
}

function image(id: string, config?: Record<string, unknown>): ArtworkImageLayer {
  return { ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }), id, config };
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

const SHARED = { sharedLayerId: 'shared-1', isSharedLayer: true };

function sharedIn(layoutItems: ArtworkLayoutItem[], layoutId: string, layerId: string) {
  return readSharedLayerFields(findLayerInLayout(artworkLayerSet, layoutItems, layoutId, layerId));
}

function configIn(layoutItems: ArtworkLayoutItem[], layoutId: string, layerId: string) {
  const layer = findLayerInLayout(artworkLayerSet, layoutItems, layoutId, layerId) as {
    config?: Record<string, unknown>;
  } | null;
  return layer?.config;
}

const liveShared = (layoutId: string, layerId: string) =>
  sharedIn(store().layoutItems, layoutId, layerId);
const liveConfig = (layoutId: string, layerId: string) =>
  configIn(store().layoutItems, layoutId, layerId);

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
              text('txt'),
              image('plain'),
              text('shared-a', { ...SHARED, config: { allowPersonalize: true } }),
              text('solo', { sharedLayerId: 'shared-9', isSharedLayer: true }),
            ],
          }),
          layout({
            id: 'board-2',
            layers: [
              text('shared-b', { ...SHARED, config: { allowPersonalize: true } }),
              group('grp', [text('shared-c', SHARED)]),
              text('detached', { sharedLayerId: 'shared-1', isSharedLayer: false }),
            ],
          }),
        ],
      },
      {
        id: 2,
        name: 'Page 2',
        sortOrder: 1,
        layoutItems: [layout({ id: 'board-3', layers: [text('shared-d', SHARED), text('other')] })],
      },
    ],
  });
}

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

describe('setLayersShared', () => {
  it('shares the layers and records one undo step right away', () => {
    editBoard(10);
    const pastBefore = store().past.length;

    store().setLayersShared('board-1', ['txt', 'plain'], true);

    expect(liveShared('board-1', 'txt')).toEqual({
      sharedLayerId: expect.any(String),
      isSharedLayer: true,
    });
    expect(liveShared('board-1', 'plain')).toEqual({});
    expect(store().past).toHaveLength(pastBefore + 1);
    expect(store().present?.layoutItems).toBe(store().layoutItems);
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('undo removes the share and redo restores the same id', () => {
    store().setLayersShared('board-1', ['txt'], true);
    const { sharedLayerId } = liveShared('board-1', 'txt');

    store().undo();
    expect(liveShared('board-1', 'txt')).toEqual({});

    store().redo();
    expect(liveShared('board-1', 'txt')).toEqual({ sharedLayerId, isSharedLayer: true });
  });

  it('detaches as its own undoable step and keeps the group id', () => {
    const pastBefore = store().past.length;

    store().setLayersShared('board-1', ['shared-a'], false);

    expect(liveShared('board-1', 'shared-a')).toEqual({
      sharedLayerId: 'shared-1',
      isSharedLayer: false,
    });
    expect(store().past).toHaveLength(pastBefore + 1);

    store().undo();
    expect(liveShared('board-1', 'shared-a')).toEqual(SHARED);
  });

  it('is a no-op when nothing would change', () => {
    const before = store().layoutItems;
    const pastBefore = store().past.length;

    store().setLayersShared('board-1', ['plain', 'shared-a'], true);
    store().setLayersShared('board-1', ['txt'], false);
    store().setLayersShared('missing', ['txt'], true);

    expect(store().layoutItems).toBe(before);
    expect(store().past).toHaveLength(pastBefore);
    expect(store().dirtyPageIds).toEqual([]);
  });
});

describe('updateLayerConfig on a shared layer', () => {
  it('applies the patch to every member of the group, nested ones included', () => {
    store().updateLayerConfig('board-1', 'shared-a', { allowPersonalize: false });

    expect(liveConfig('board-1', 'shared-a')).toEqual({ allowPersonalize: false });
    expect(liveConfig('board-2', 'shared-b')).toEqual({ allowPersonalize: false });
    expect(liveConfig('board-2', 'shared-c')).toEqual({ allowPersonalize: false });
  });

  it('leaves other groups, detached and plain layers untouched', () => {
    store().updateLayerConfig('board-1', 'shared-a', { allowPersonalize: false });

    expect(liveConfig('board-1', 'solo')).toBeUndefined();
    expect(liveConfig('board-1', 'txt')).toBeUndefined();
    expect(liveConfig('board-2', 'detached')).toBeUndefined();
  });

  it('syncs the group members on inactive pages and marks those pages dirty', () => {
    store().updateLayerConfig('board-1', 'shared-a', { allowPersonalize: false });

    expect(configIn(store().pageContents[2] ?? [], 'board-3', 'shared-d')).toEqual({
      allowPersonalize: false,
    });
    expect(configIn(store().pageContents[2] ?? [], 'board-3', 'other')).toBeUndefined();
    expect(store().dirtyPageIds).toEqual(expect.arrayContaining([1, 2]));
  });

  it('does not sync a detached layer or a non-shared layer', () => {
    store().updateLayerConfig('board-2', 'detached', { allowPersonalize: false });
    store().updateLayerConfig('board-1', 'txt', { personalizeFontFamily: true });

    expect(liveConfig('board-2', 'detached')).toEqual({ allowPersonalize: false });
    expect(liveConfig('board-1', 'shared-a')).toEqual({ allowPersonalize: true });
    expect(liveConfig('board-1', 'txt')).toEqual({ personalizeFontFamily: true });
    expect(liveConfig('board-2', 'shared-b')).toEqual({ allowPersonalize: true });
    expect(store().dirtyPageIds).toEqual([1]);
  });

  it('rewrites history so undo keeps the synced config on every member', () => {
    editBoard(10);
    editBoard(20);
    store().undo();

    store().updateLayerConfig('board-1', 'shared-a', { allowPersonalize: false });

    for (const snapshot of [
      store().baseline,
      store().present,
      ...store().past,
      ...store().future,
    ]) {
      const items = snapshot?.layoutItems ?? [];
      expect(configIn(items, 'board-1', 'shared-a')).toEqual({ allowPersonalize: false });
      expect(configIn(items, 'board-2', 'shared-b')).toEqual({ allowPersonalize: false });
      expect(configIn(items, 'board-2', 'shared-c')).toEqual({ allowPersonalize: false });
    }
    store().undo();
    expect(liveConfig('board-2', 'shared-b')).toEqual({ allowPersonalize: false });
    store().redo();
    store().redo();
    expect(liveConfig('board-2', 'shared-c')).toEqual({ allowPersonalize: false });
    expect(store().layoutItems[0].xCoordinate).toBe(20);
  });

  it('never records an undo step', () => {
    editBoard(10);
    const pastBefore = store().past.length;

    store().updateLayerConfig('board-1', 'shared-a', { allowPersonalize: false });
    vi.advanceTimersByTime(500);
    store().commitCanvas();

    expect(store().past).toHaveLength(pastBefore);
    expect(store().future).toHaveLength(0);
  });
});
