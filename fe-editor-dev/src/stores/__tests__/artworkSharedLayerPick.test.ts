import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  selectIsCanvasSelectOnly,
  selectSharedLayerPickCandidates,
  selectSharedLayerPickLayoutId,
} from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();

function text(id: string): ArtworkTextLayer {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id };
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

const BOARD_1 = () =>
  layout({
    id: 'board-1',
    layers: [
      text('txt'),
      image('dyn', { dynamic: true }),
      image('plain'),
      group('grp', [text('nested')]),
    ],
  });

function seed(): void {
  store().hydrateDocument({
    pages: [
      {
        id: 1,
        name: 'Page 1',
        sortOrder: 0,
        layoutItems: [BOARD_1(), layout({ id: 'board-2', layers: [text('txt-2')] })],
      },
      { id: 2, name: 'Page 2', sortOrder: 1, layoutItems: [layout({ id: 'board-3' })] },
    ],
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  seed();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('enterSharedLayerPick', () => {
  it('starts pick mode on the layout and drops the current layer selection', () => {
    store().selectLayer('board-2', 'txt-2', 'text');
    store().setPropertyPanelActiveTab('personalize');

    store().enterSharedLayerPick('board-1');

    expect(store().sharedLayerPickLayoutId).toBe('board-1');
    expect(store().activeLayoutId).toBe('board-1');
    expect(store().selectedLayoutIds).toEqual(['board-1']);
    expect(store().selectedLayers).toEqual([]);
    expect(store().primarySelectedLayerId).toBeNull();
    expect(store().propertyPanelActiveTab).toBeNull();
  });
});

describe('exitSharedLayerPick', () => {
  it('leaves pick mode and reselects the picked layout by default', () => {
    store().enterSharedLayerPick('board-1');
    store().appendLayerSelection('board-1', 'txt', 'text');

    store().exitSharedLayerPick();

    expect(store().sharedLayerPickLayoutId).toBeNull();
    expect(store().selectedLayers).toEqual([]);
    expect(store().activeLayoutId).toBe('board-1');
    expect(store().selectedLayoutIds).toEqual(['board-1']);
  });

  it('keeps the picked layers selected with keepSelection', () => {
    store().enterSharedLayerPick('board-1');
    store().appendLayerSelection('board-1', 'txt', 'text');
    store().appendLayerSelection('board-1', 'dyn', 'image');

    store().exitSharedLayerPick({ keepSelection: true });

    expect(store().sharedLayerPickLayoutId).toBeNull();
    expect(store().selectedLayers.map((layer) => layer.id)).toEqual(['txt', 'dyn']);
    expect(store().primarySelectedLayerId).toBe('dyn');
  });

  it('is a no-op outside pick mode', () => {
    store().selectLayer('board-2', 'txt-2', 'text');
    const before = store();

    store().exitSharedLayerPick();

    expect(store().selectedLayers).toBe(before.selectedLayers);
    expect(store().activeLayoutId).toBe('board-2');
  });
});

describe('pick mode resets with the selection context', () => {
  it('ends when the page switches', () => {
    store().enterSharedLayerPick('board-1');
    store().switchPage(2);
    expect(store().sharedLayerPickLayoutId).toBeNull();
  });

  it('ends on hydrate', () => {
    store().enterSharedLayerPick('board-1');
    store().hydrate({
      layoutItems: [BOARD_1()],
      activeLayoutId: 'board-1',
      selectedLayoutIds: ['board-1'],
    });
    expect(store().sharedLayerPickLayoutId).toBeNull();
  });

  it('ends on undo and redo', () => {
    store().moveLayout('board-1', 10, 0);
    store().commitCanvas();
    store().enterSharedLayerPick('board-1');

    store().undo();
    expect(store().sharedLayerPickLayoutId).toBeNull();

    store().enterSharedLayerPick('board-1');
    store().redo();
    expect(store().sharedLayerPickLayoutId).toBeNull();
  });
});

describe('selectSharedLayerPickLayoutId', () => {
  it('is null outside pick mode and when the picked layout is gone or is the canvas', () => {
    expect(selectSharedLayerPickLayoutId(store())).toBeNull();

    store().enterSharedLayerPick('board-1');
    expect(selectSharedLayerPickLayoutId(store())).toBe('board-1');

    useArtworkEditorStore.setState({ sharedLayerPickLayoutId: 'missing' });
    expect(selectSharedLayerPickLayoutId(store())).toBeNull();

    useArtworkEditorStore.setState({
      layoutItems: [layout({ id: 'canvas', isCanvas: true })],
      sharedLayerPickLayoutId: 'canvas',
    });
    expect(selectSharedLayerPickLayoutId(store())).toBeNull();
  });
});

describe('selectIsCanvasSelectOnly', () => {
  it('is true in pick mode or in Personalize mode, false otherwise', () => {
    expect(selectIsCanvasSelectOnly(store())).toBe(false);

    store().enterSharedLayerPick('board-1');
    expect(selectIsCanvasSelectOnly(store())).toBe(true);
    store().exitSharedLayerPick();
    expect(selectIsCanvasSelectOnly(store())).toBe(false);

    store().selectLayer('board-1', 'dyn', 'image');
    store().setPropertyPanelActiveTab('personalize');
    expect(selectIsCanvasSelectOnly(store())).toBe(true);
  });
});

describe('selectSharedLayerPickCandidates', () => {
  it('lists only the root shareable layers of the picked layout, in layer order', () => {
    expect(selectSharedLayerPickCandidates(store())).toEqual([]);

    store().enterSharedLayerPick('board-1');

    expect(selectSharedLayerPickCandidates(store()).map((layer) => layer.id)).toEqual([
      'txt',
      'dyn',
    ]);
  });

  it('excludes layers that are already shared (spec 3.4.1 §4.4)', () => {
    store().setLayersShared('board-1', ['txt'], true);
    store().enterSharedLayerPick('board-1');

    expect(selectSharedLayerPickCandidates(store()).map((layer) => layer.id)).toEqual(['dyn']);
  });

  it('is memoised on the layout layers reference', () => {
    store().enterSharedLayerPick('board-1');
    const first = selectSharedLayerPickCandidates(store());

    store().appendLayerSelection('board-1', 'txt', 'text');
    expect(selectSharedLayerPickCandidates(store())).toBe(first);

    store().moveLayer('board-1', 'txt', 5, 5);
    const next = selectSharedLayerPickCandidates(store());
    expect(next).not.toBe(first);
    expect(next.map((layer) => layer.id)).toEqual(['txt', 'dyn']);
  });

  it('returns the shared empty list for a layout without layers', () => {
    store().switchPage(2);
    store().enterSharedLayerPick('board-3');
    expect(selectSharedLayerPickCandidates(store())).toEqual([]);
  });
});
