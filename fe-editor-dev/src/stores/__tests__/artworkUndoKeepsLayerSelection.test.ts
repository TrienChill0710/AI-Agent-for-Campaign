import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

function layout(id: string, xCoordinate: number, layers: ArtworkLayoutItem['layers'] = []) {
  return {
    id,
    name: id,
    xCoordinate,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  } satisfies ArtworkLayoutItem;
}

const textLayer = (id: string, x: number, y: number, zCoordinate: number) => ({
  ...createDefaultArtworkTextLayer({ x, y, zCoordinate }),
  id,
});

const groupLayer = (id: string): ArtworkObjectLayer => ({
  id,
  type: 'OBJECT',
  mode: 'object',
  objectRole: 'group',
  name: 'Group',
  xCoordinate: 100,
  yCoordinate: 200,
  width: 120,
  height: 80,
  naturalWidth: 120,
  naturalHeight: 80,
  zCoordinate: 1,
  rotation: 0,
  opacity: 100,
  transform: { flipX: false, flipY: false },
  layers: [textLayer('child-a', 10, 20, 1), textLayer('child-b', 50, 60, 2)],
});

const store = () => useArtworkEditorStore.getState();

function seed(layoutItems: ArtworkLayoutItem[]) {
  store().hydrate({ layoutItems, activeLayoutId: 'layout-1', selectedLayoutIds: ['layout-1'] });
}

function addText(layoutId = 'layout-1'): string {
  const id = store().addTextLayer(layoutId, 50, 50);
  if (!id) throw new Error('failed to create text layer');
  store().commitCanvas();
  return id;
}

const selection = () => ({
  ids: store().selectedLayers.map((layer) => layer.id),
  primary: store().primarySelectedLayerId,
  activeLayoutId: store().activeLayoutId,
  selectedLayoutIds: store().selectedLayoutIds,
});

beforeEach(() => {
  seed([layout('layout-1', 0), layout('layout-2', 600)]);
});

describe('undo/redo keeps the layer selection', () => {
  it('keeps the edited layer selected, with its panel state, through undo and redo', () => {
    const id = addText();
    store().selectLayer('layout-1', id, 'text');
    store().setPropertyPanelActiveTab('personalize');
    store().setTextPanelDismissed(true);
    store().renameLayer('layout-1', id, 'Renamed');
    store().commitCanvas();

    store().undo();
    expect(selection()).toEqual({
      ids: [id],
      primary: id,
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    expect(store().propertyPanelActiveTab).toBe('personalize');
    expect(store().textPanelDismissed).toBe(true);

    store().redo();
    expect(selection().ids).toEqual([id]);
  });

  it('falls back to the layout selection when the selected layer is undone away', () => {
    const id = addText();
    store().selectLayer('layout-1', id, 'text');

    store().undo();
    expect(store().layoutItems[0].layers ?? []).toHaveLength(0);
    expect(selection()).toEqual({
      ids: [],
      primary: null,
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
  });

  it('follows a layer that undo moves back to another layout', () => {
    const id = addText('layout-1');
    store().moveLayerToLayout(id, 'layout-1', 'layout-2', 100, 100);
    store().commitCanvas();
    store().selectLayer('layout-2', id, 'text');

    store().undo();
    expect(selection()).toMatchObject({
      ids: [id],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
  });

  it('keeps the survivors of a selection across layouts, and the layouts that hold them', () => {
    const kept = addText('layout-1');
    const added = addText('layout-2');
    store().setLayerSelection(
      [
        { id: kept, mode: 'text' },
        { id: added, mode: 'text' },
      ],
      ['layout-1', 'layout-2'],
    );

    store().undo();
    expect(selection()).toEqual({
      ids: [kept],
      primary: kept,
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
  });

  it('opens a fresh panel when another layer takes over as primary', () => {
    const kept = addText();
    const added = addText();
    store().setLayerSelection(
      [
        { id: kept, mode: 'text' },
        { id: added, mode: 'text' },
      ],
      ['layout-1'],
    );
    store().setPropertyPanelActiveTab('personalize');
    store().setTextPanelDismissed(true);

    store().undo();
    expect(selection().primary).toBe(kept);
    expect(store().propertyPanelActiveTab).toBe('design');
    expect(store().textPanelDismissed).toBe(false);
  });

  it('keeps a layer selected inside a group', () => {
    seed([layout('layout-1', 0, [groupLayer('group-1')]), layout('layout-2', 600)]);
    store().selectLayer('layout-1', 'child-a', 'text');
    store().renameLayer('layout-1', 'group-1', 'Renamed group');
    store().commitCanvas();

    store().undo();
    expect(selection()).toEqual({
      ids: ['child-a'],
      primary: 'child-a',
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
  });
});
