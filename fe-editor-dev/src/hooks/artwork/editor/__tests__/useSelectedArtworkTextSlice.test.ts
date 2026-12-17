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
import {
  resolveArtworkTextTargets,
  useArtworkMultiTextLayers,
  useArtworkTextActionTargets,
  useArtworkTextBroadcastAction,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';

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

describe('resolveArtworkTextTargets', () => {
  it('resolves a single selected text layer', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');

    const targets = resolveArtworkTextTargets(store().selectedLayers, store().layoutItems);

    expect(targets.map((t) => String(t.layer.id))).toEqual(['t1']);
    expect(targets[0].layoutId).toBe('layout-1');
  });

  it('flattens text children of a selected group (any nesting depth)', () => {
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

    const targets = resolveArtworkTextTargets(store().selectedLayers, store().layoutItems);

    expect(targets.map((t) => String(t.layer.id))).toEqual(['t1', 't2', 't3']);
  });

  it('ignores non-text selections', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [createDefaultArtworkStarMapLayer({ id: 's1', x: 0, y: 0, zCoordinate: 1 })],
      }),
    ]);
    store().selectLayer('layout-1', 's1', 'starmap');

    expect(resolveArtworkTextTargets(store().selectedLayers, store().layoutItems)).toEqual([]);
  });

  it('returns an empty list when nothing is selected', () => {
    expect(resolveArtworkTextTargets([], store().layoutItems)).toEqual([]);
  });
});

describe('useArtworkMultiTextLayers', () => {
  it('returns all text layers for a multi selection', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');

    const { result } = renderHook(() => useArtworkMultiTextLayers());

    expect(result.current.map((layer) => layer.id)).toEqual(['t1', 't2']);
  });

  it('stays an empty list for a single selection', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');

    const { result } = renderHook(() => useArtworkMultiTextLayers());

    expect(result.current).toEqual([]);
  });
});

describe('useArtworkTextActionTargets', () => {
  it('exposes the selected text ids and their warp types', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');

    const { result } = renderHook(() => useArtworkTextActionTargets());

    expect(result.current.ids).toEqual(['t1', 't2']);
    expect(result.current.warpTypesKey).toBe('none,none');
  });

  it('flattens text children of a selected group into the targets', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [objectLayer('g1', [objectLayer('g2', [textLayer('t1')]), textLayer('t2')])],
      }),
    ]);
    store().selectLayer('layout-1', 'g1', 'object');

    const { result } = renderHook(() => useArtworkTextActionTargets());

    expect(result.current.ids).toEqual(['t1', 't2']);
  });

  it('reports no targets when nothing relevant is selected', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);

    const { result } = renderHook(() => useArtworkTextActionTargets());

    expect(result.current.ids).toEqual([]);
    expect(result.current.warpTypesKey).toBe('');
  });
});

describe('useArtworkTextBroadcastAction', () => {
  it('broadcasts to every selected text layer', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');

    const { result } = renderHook(() => useArtworkTextBroadcastAction());
    act(() => result.current(store().updateTextFont, { size: 42 }));

    const sizes = (store().layoutItems[0].layers ?? [])
      .filter(isArtworkTextLayer)
      .map((layer) => layer.font.size);
    expect(sizes).toEqual([42, 42]);
  });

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

    const { result } = renderHook(() => useArtworkTextBroadcastAction());
    act(() => result.current(store().updateTextFont, { size: 42 }));

    const group = store().layoutItems[0].layers?.[0] as ArtworkObjectLayer;
    const sizes = flattenLeaves(group.layers)
      .filter(isArtworkTextLayer)
      .map((layer) => layer.font.size);
    expect(sizes).toEqual([42, 42, 42]);
  });

  it('targets only the text layer when the selection mixes kinds', () => {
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

    const { result } = renderHook(() => useArtworkTextBroadcastAction());
    act(() => result.current(store().updateTextFont, { size: 42 }));

    const layers = store().layoutItems[0].layers ?? [];
    expect(layers.filter(isArtworkTextLayer).map((layer) => layer.font.size)).toEqual([42]);
  });

  it('is a no-op when nothing is selected', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);

    const { result } = renderHook(() => useArtworkTextBroadcastAction());
    act(() => result.current(store().updateTextFont, { size: 42 }));

    expect((store().layoutItems[0].layers?.[0] as { font: { size: number } }).font.size).not.toBe(
      42,
    );
  });
});
