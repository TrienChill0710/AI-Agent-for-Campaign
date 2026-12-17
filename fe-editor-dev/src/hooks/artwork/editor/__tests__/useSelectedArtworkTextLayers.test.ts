import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { flattenLeaves } from '@makeit-pod/core/artwork/engines/scene/tree';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { useArtworkMultiSelection } from '@/hooks/artwork/editor/useArtworkMultiSelection';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import { useSelectedArtworkTextLayers } from '@/hooks/artwork/editor/useSelectedArtworkTextLayers';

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

function textLayer(id: string) {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id };
}

function objectLayer(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 200,
    height: 200,
    naturalWidth: 200,
    naturalHeight: 200,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}

const store = () => useArtworkEditorStore.getState();

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  store().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
  useArtworkEditorStore.setState({
    selectedLayers: [],
    primarySelectedLayerId: null,
  });
}

beforeEach(() => {
  seed([layout({ id: 'layout-1' })]);
});

describe('useSelectedArtworkTextLayers', () => {
  it('recursively returns text layers inside nested selected objects', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [
          objectLayer('obj3', [
            objectLayer('obj1', [textLayer('t1')]),
            objectLayer('obj2', [textLayer('t2'), textLayer('t3')]),
          ]),
        ],
      }),
    ]);
    store().selectLayer('layout-1', 'obj3', 'object');

    const { result } = renderHook(() => useSelectedArtworkTextLayers());

    expect(result.current.map((layer) => layer.id)).toEqual(['t1', 't2', 't3']);
  });
});

describe('useArtworkTextPropertyActions', () => {
  it('broadcasts to every text layer inside a nested group', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [
          objectLayer('g1', [
            objectLayer('g2', [textLayer('t1'), textLayer('t2')]),
            textLayer('t3'),
          ]),
        ],
      }),
    ]);
    store().selectLayer('layout-1', 'g1', 'object');

    const { result } = renderHook(() => useArtworkTextPropertyActions());
    act(() => result.current.updateTextFont({ size: 42 }));

    const group = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const sizes = flattenLeaves(group.layers)
      .filter(isArtworkTextLayer)
      .map((layer) => layer.font.size);
    expect(sizes).toEqual([42, 42, 42]);
  });

  it('exposes the whole text selection as the live-preview target', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [textLayer('t1'), textLayer('t2')],
      }),
    ]);
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');

    const { result } = renderHook(() => useArtworkTextPropertyActions());

    expect(result.current.targetIds).toEqual(['t1', 't2']);
    expect(result.current.targetLayers.map((layer) => layer.id)).toEqual(['t1', 't2']);
  });

  it('flattens nested group children into the preview target', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [objectLayer('g1', [objectLayer('g2', [textLayer('t1')]), textLayer('t2')])],
      }),
    ]);
    store().selectLayer('layout-1', 'g1', 'object');

    const { result } = renderHook(() => useArtworkTextPropertyActions());

    expect(result.current.targetIds).toEqual(['t1', 't2']);
    expect(result.current.targetLayers.map((layer) => layer.id)).toEqual(['t1', 't2']);
  });

  it('falls back to the primary layer when the selection mixes kinds', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [
          createDefaultArtworkStarMapLayer({ id: 's1', x: 0, y: 0, zCoordinate: 1 }),
          textLayer('t1'),
        ],
      }),
    ]);
    store().selectLayer('layout-1', 's1', 'starmap');
    store().appendLayerSelection('layout-1', 't1', 'text');

    const { result } = renderHook(() => useArtworkTextPropertyActions());

    expect(result.current.targetIds).toEqual(['t1']);
    expect(result.current.targetLayers.map((layer) => layer.id)).toEqual(['t1']);
  });

  it('reports no preview target when nothing is selected', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);

    const { result } = renderHook(() => useArtworkTextPropertyActions());

    expect(result.current.targetIds).toEqual([]);
    expect(result.current.targetLayers).toEqual([]);
  });
});

describe('useArtworkMultiSelection', () => {
  it('keeps direct object children for transform operations', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [
          objectLayer('group', [
            objectLayer('object-child', [textLayer('t1')]),
            createDefaultArtworkStarMapLayer({ id: 's1', x: 100, y: 0, zCoordinate: 2 }),
          ]),
        ],
      }),
    ]);
    store().selectLayer('layout-1', 'group', 'object');

    const { result } = renderHook(() => useArtworkMultiSelection({ includeObjectChildren: true }));

    expect(result.current.layers.map((layer) => layer.id)).toEqual(['object-child', 's1']);
  });
});
