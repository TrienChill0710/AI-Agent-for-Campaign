import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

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

function groupLayer(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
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
  } as ArtworkObjectLayer;
}

const store = () => useArtworkEditorStore.getState();

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
  useArtworkEditorStore.setState({
    selectedLayers: [],
    primarySelectedLayerId: null,
    textPanelDismissed: false,
  });
}

beforeEach(() => {
  seed([layout({ id: 'layout-1' })]);
});

describe('toggleLayerHidden deselect (US-12D EC-07)', () => {
  it('clears layer selection when hiding a parent with a selected child', () => {
    seed([layout({ id: 'layout-1', layers: [groupLayer('g1', [textLayer('t1')])] })]);
    store().selectLayer('layout-1', 't1', 'text');
    expect(store().primarySelectedLayerId).toBe('t1');

    store().toggleLayerHidden('layout-1', 'g1');

    expect(store().primarySelectedLayerId).toBeNull();
    expect(store().selectedLayers).toEqual([]);
  });

  it('keeps selection when hiding the selected layer itself', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');

    store().toggleLayerHidden('layout-1', 't1');

    // Hidden stays selectable from the panel — selection is kept.
    expect(store().primarySelectedLayerId).toBe('t1');
  });

  it('keeps selection when unhiding a parent', () => {
    const hiddenGroup = { ...groupLayer('g1', [textLayer('t1')]), hidden: true };
    seed([layout({ id: 'layout-1', layers: [hiddenGroup] })]);
    store().selectLayer('layout-1', 't1', 'text');

    store().toggleLayerHidden('layout-1', 'g1');

    expect(store().primarySelectedLayerId).toBe('t1');
  });

  it('clears layer selection when hiding a layout containing the selection', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');

    store().toggleLayoutsHidden(['layout-1']);

    expect(store().primarySelectedLayerId).toBeNull();
    expect(store().selectedLayers).toEqual([]);
  });
});
