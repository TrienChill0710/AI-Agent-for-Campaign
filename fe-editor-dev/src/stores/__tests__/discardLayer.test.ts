import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const LAYOUT_ID = 'layout-1';

const layout = (layers?: ArtworkLayoutItem['layers']): ArtworkLayoutItem => ({
  id: LAYOUT_ID,
  name: LAYOUT_ID,
  xCoordinate: 0,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  ...(layers ? { layers } : {}),
});

const store = () => useArtworkEditorStore.getState();

const layerIds = (items: ArtworkLayoutItem[] = store().layoutItems) =>
  (items.find((item) => item.id === LAYOUT_ID)?.layers ?? []).map((layer) =>
    String((layer as { id?: string }).id),
  );

function addPlaceholder(): string {
  const id = store().addImageLayer(LAYOUT_ID, 10, 10, '/placeholder.png', { placeholder: true });
  if (!id) throw new Error('layer was not added');
  store().commitCanvas();
  return id;
}

describe('discardLayer', () => {
  beforeEach(() => {
    store().hydrate({ layoutItems: [layout()], activeLayoutId: '', selectedLayoutIds: [] });
  });

  it('removes the layer and leaves no undo step on an untouched document', () => {
    const id = addPlaceholder();
    expect(store().canUndo).toBe(true);

    store().discardLayer(LAYOUT_ID, id);

    expect(layerIds()).toEqual([]);
    expect(store().past).toEqual([]);
    expect(store().canUndo).toBe(false);
    expect(store().canRedo).toBe(false);
  });

  it('clears the selection of the removed layer', () => {
    const id = addPlaceholder();
    useArtworkEditorStore.setState({ primarySelectedLayerId: id });

    store().discardLayer(LAYOUT_ID, id);

    expect(store().primarySelectedLayerId).toBeNull();
  });

  it('keeps earlier edits undoable and never brings the discarded layer back', () => {
    const kept = addPlaceholder();
    const discarded = addPlaceholder();

    store().discardLayer(LAYOUT_ID, discarded);

    expect(layerIds()).toEqual([kept]);
    expect(store().past).toHaveLength(1);

    store().undo();
    expect(layerIds()).toEqual([]);
    expect(store().canUndo).toBe(false);

    store().redo();
    expect(layerIds()).toEqual([kept]);
    expect(store().canRedo).toBe(false);
  });

  it('strips the layer from every history snapshot', () => {
    const discarded = addPlaceholder();
    const later = addPlaceholder();

    store().discardLayer(LAYOUT_ID, discarded);

    expect(layerIds()).toEqual([later]);
    const snapshots = [...store().past, store().present, ...store().future];
    for (const snapshot of snapshots) {
      expect(layerIds(snapshot?.layoutItems ?? [])).not.toContain(discarded);
    }
    store().undo();
    expect(layerIds()).toEqual([]);
  });

  it('does nothing for a layer that no longer exists', () => {
    const kept = addPlaceholder();
    const pastBefore = store().past;

    store().discardLayer(LAYOUT_ID, 'missing-layer');

    expect(layerIds()).toEqual([kept]);
    expect(store().past).toEqual(pastBefore);
    expect(store().canUndo).toBe(true);
  });
});
