import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { selectActivePropertyPanel, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';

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

const store = () => useArtworkEditorStore.getState();
const activePanel = () => selectActivePropertyPanel(store());

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
  // hydrate() already resets layer selection; this is just belt-and-suspenders per test.
  useArtworkEditorStore.setState({
    selectedLayers: [],
    primarySelectedLayerId: null,
    textPanelDismissed: false,
  });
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

beforeEach(() => {
  seed([layout({ id: 'layout-1' })]);
});

describe('selectActivePropertyPanel', () => {
  it('returns null when nothing is selected', () => {
    expect(activePanel()).toBeNull();
  });

  it('returns "text" when a single text layer is selected', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    expect(activePanel()).toBe('text');
  });

  it('closes the text panel once dismissed for the current selection', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setTextPanelDismissed(true);
    expect(activePanel()).toBeNull();
  });

  it('reopens the text panel when a fresh text layer is selected after dismissal', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setTextPanelDismissed(true);
    store().selectLayer('layout-1', 't2', 'text');
    expect(activePanel()).toBe('text');
  });

  it('shows a multi-text panel as "text" regardless of dismissal', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', 't2', 'text');
    store().setTextPanelDismissed(true);
    expect(activePanel()).toBe('text');
  });

  it('prioritises starmap over a dismissible text panel', () => {
    seed([layout({ id: 'layout-1' })]);
    const id = store().addLayer(
      'layout-1',
      createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 0, diameter: 200 }),
    );
    expect(id).toBeTruthy();
    expect(activePanel()).toBe('starmap');
  });

  it('prioritises crossword over a dismissible text panel', () => {
    seed([layout({ id: 'layout-1' })]);
    const id = store().addLayer(
      'layout-1',
      createDefaultArtworkCrosswordLayer({ x: 0, y: 0, zCoordinate: 0 }),
    );
    expect(id).toBeTruthy();
    expect(activePanel()).toBe('crossword');
  });

  it('returns "multi" for a heterogeneous multi-selection', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    const starId = store().addLayer(
      'layout-1',
      createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 0, diameter: 200 }),
    );
    // Select the text layer, then add the starmap layer to the selection → mixed kinds.
    store().selectLayer('layout-1', 't1', 'text');
    store().appendLayerSelection('layout-1', starId as string, 'starmap');
    expect(activePanel()).toBe('multi');
  });

  it('routes an object containing multiple text layers to the text multi panel', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [objectLayer('obj1', [textLayer('t1'), textLayer('t2')])],
      }),
    ]);
    store().selectLayer('layout-1', 'obj1', 'object');
    expect(activePanel()).toBe('text');
  });

  it('routes nested text-only objects to the text multi panel', () => {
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
    expect(activePanel()).toBe('text');
  });

  it('routes an object containing mixed layer kinds to the generic multi panel', () => {
    seed([
      layout({
        id: 'layout-1',
        layers: [
          objectLayer('obj1', [
            textLayer('t1'),
            createDefaultArtworkStarMapLayer({ id: 's1', x: 0, y: 0, zCoordinate: 2 }),
          ]),
        ],
      }),
    ]);
    store().selectLayer('layout-1', 'obj1', 'object');
    expect(activePanel()).toBe('multi');
  });

  it('clears the panel and resets dismissal when the layout selection changes', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] }), layout({ id: 'layout-2' })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setTextPanelDismissed(true);
    store().setActiveLayoutId('layout-2');
    expect(store().textPanelDismissed).toBe(false);
    expect(activePanel()).toBeNull();
  });

  it('keeps the personalize tab when re-selecting the same layer (drag end)', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 't1', 'text');
    expect(store().propertyPanelActiveTab).toBe('personalize');
  });

  it('keeps the personalize tab when selecting a different layer', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 't2', 'text');
    expect(store().propertyPanelActiveTab).toBe('personalize');
  });

  it('falls back to the design tab when selecting a layer without a personalize tab', () => {
    seed([
      layout({ id: 'layout-1', layers: [textLayer('t1'), objectLayer('obj1', [textLayer('t2')])] }),
    ]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 'obj1', 'object');
    expect(store().propertyPanelActiveTab).toBe('design');
  });

  it('stays on the design tab when selecting a different layer', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1'), textLayer('t2')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setPropertyPanelActiveTab('design');
    store().selectLayer('layout-1', 't2', 'text');
    expect(store().propertyPanelActiveTab).toBe('design');
  });

  it('keeps the dismissal state when re-selecting the same layer', () => {
    seed([layout({ id: 'layout-1', layers: [textLayer('t1')] })]);
    store().selectLayer('layout-1', 't1', 'text');
    store().setTextPanelDismissed(true);
    store().selectLayer('layout-1', 't1', 'text');
    expect(store().textPanelDismissed).toBe(true);
  });

  it('returns null when the primary selected layer is locked (US-12C)', () => {
    seed([layout({ id: 'layout-1', layers: [{ ...textLayer('t1'), locked: true }] })]);
    store().selectLayer('layout-1', 't1', 'text');
    // Row stays selected in the panel, but no context bar (locked = no edit).
    expect(store().primarySelectedLayerId).toBe('t1');
    expect(activePanel()).toBeNull();
  });

  it('still shows the panel for an unlocked child of a locked group (US-12C R-L16)', () => {
    const lockedGroup = { ...objectLayer('g1', [textLayer('t1')]), locked: true };
    seed([layout({ id: 'layout-1', layers: [lockedGroup] })]);
    store().selectLayer('layout-1', 't1', 'text');
    expect(activePanel()).toBe('text');
  });
});
