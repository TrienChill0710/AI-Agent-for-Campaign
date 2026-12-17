import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { readSharedLayerFields } from '@makeit-pod/core/artwork/model/sharedLayer';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { useSharedLayerActions } from '@/hooks/artwork/editor/useSharedLayerActions';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock('@/components/system/Toast/Toast', () => ({ default: { success: toastSuccess } }));

const store = () => useArtworkEditorStore.getState();

function text(id: string, extra: Record<string, unknown> = {}) {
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

const liveShared = (layoutId: string, layerId: string) =>
  readSharedLayerFields(findLayerInLayout(artworkLayerSet, store().layoutItems, layoutId, layerId));

function seed(): void {
  store().hydrate({
    layoutItems: [
      layout({
        id: 'board-1',
        layers: [
          text('top'),
          group('grp', [text('nested')]),
          image('dyn', { dynamic: true }),
          image('plain'),
          text('shared', { sharedLayerId: 'shared-1', isSharedLayer: true }),
        ],
      }),
      layout({ id: 'board-2', layers: [text('other')] }),
    ],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
}

function setup() {
  const openPanel = vi.fn();
  const onFirstShare = vi.fn();
  const { result } = renderHook(() => useSharedLayerActions({ openPanel, onFirstShare }));
  return { ...result.current, openPanel, onFirstShare };
}

beforeEach(() => {
  toastSuccess.mockClear();
  seed();
});

describe('shareLayers', () => {
  it('shares the layers, leaves pick mode keeping the selection and opens the Layer panel', () => {
    store().enterSharedLayerPick('board-1');
    store().appendLayerSelection('board-1', 'dyn', 'image');
    store().appendLayerSelection('board-1', 'top', 'text');
    const { shareLayers, openPanel, onFirstShare } = setup();

    shareLayers(['dyn', 'top'], 'board-1');

    expect(liveShared('board-1', 'dyn').isSharedLayer).toBe(true);
    expect(liveShared('board-1', 'top').isSharedLayer).toBe(true);
    expect(store().sharedLayerPickLayoutId).toBeNull();
    expect(store().selectedLayers.map((layer) => layer.id)).toEqual(['dyn', 'top']);
    expect(openPanel).toHaveBeenCalledWith('layer');
    expect(onFirstShare).toHaveBeenCalledWith('board-1', 'top');
    expect(toastSuccess).toHaveBeenCalledOnce();
    expect(toastSuccess).toHaveBeenCalledWith('2 shared layers created');
  });

  it('confirms a single shared layer with a singular toast', () => {
    const { shareLayers } = setup();

    shareLayers(['top'], 'board-1');

    expect(toastSuccess).toHaveBeenCalledWith('Shared layer created');
  });

  it('points the first-share callback at the first layer in Layer-panel order', () => {
    const { shareLayers, onFirstShare } = setup();

    shareLayers(['dyn', 'nested'], 'board-1');

    expect(onFirstShare).toHaveBeenCalledWith('board-1', 'nested');
  });

  it('falls back to the active layout when no layout is given', () => {
    const { shareLayers } = setup();

    shareLayers(['top']);

    expect(liveShared('board-1', 'top').isSharedLayer).toBe(true);
  });

  it('does nothing for an empty list or without a layout', () => {
    useArtworkEditorStore.setState({ activeLayoutId: '' });
    const { shareLayers, openPanel, onFirstShare } = setup();
    const before = store().layoutItems;

    shareLayers([]);
    shareLayers(['top']);

    expect(store().layoutItems).toBe(before);
    expect(openPanel).not.toHaveBeenCalled();
    expect(onFirstShare).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});

describe('detachLayers', () => {
  it('detaches the layers on the given or active layout', () => {
    const { detachLayers } = setup();

    detachLayers(['shared']);

    expect(liveShared('board-1', 'shared')).toEqual({
      sharedLayerId: 'shared-1',
      isSharedLayer: false,
    });
    expect(toastSuccess).toHaveBeenCalledWith('Layer detached');
  });

  it('does nothing for an empty list', () => {
    const { detachLayers } = setup();
    const before = store().layoutItems;

    detachLayers([]);

    expect(store().layoutItems).toBe(before);
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});

describe('pickLayerForShare', () => {
  it('lets the regular selection run outside pick mode', () => {
    const { pickLayerForShare } = setup();

    expect(pickLayerForShare('board-1', 'top', 'text')).toBe(false);
    expect(store().selectedLayers).toEqual([]);
  });

  it('toggles a candidate into the selection while picking', () => {
    store().enterSharedLayerPick('board-1');
    const { pickLayerForShare } = setup();

    expect(pickLayerForShare('board-1', 'top', 'text')).toBe(true);
    expect(pickLayerForShare('board-1', 'dyn', 'image')).toBe(true);
    expect(store().selectedLayers.map((layer) => layer.id)).toEqual(['top', 'dyn']);

    expect(pickLayerForShare('board-1', 'top', 'text')).toBe(true);
    expect(store().selectedLayers.map((layer) => layer.id)).toEqual(['dyn']);
  });

  it('swallows clicks on non-candidates and on other layouts', () => {
    store().enterSharedLayerPick('board-1');
    const { pickLayerForShare } = setup();

    expect(pickLayerForShare('board-1', 'plain', 'image')).toBe(true);
    expect(pickLayerForShare('board-1', 'nested', 'text')).toBe(true);
    expect(pickLayerForShare('board-2', 'other', 'text')).toBe(true);
    expect(store().selectedLayers).toEqual([]);
    expect(store().activeLayoutId).toBe('board-1');
  });
});
