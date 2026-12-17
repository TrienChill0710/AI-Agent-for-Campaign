import { afterEach, describe, expect, it } from 'vitest';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { EMPTY_MARQUEE_HIT_LAYER_IDS } from '@/stores/artwork/artworkSnapshot';

afterEach(() => {
  useArtworkEditorStore.getState().exitSharedLayerPick();
  useArtworkEditorStore.getState().setMarqueeHitLayerIds(EMPTY_MARQUEE_HIT_LAYER_IDS);
});

describe('marqueeHitLayerIds', () => {
  it('starts empty', () => {
    expect(useArtworkEditorStore.getState().marqueeHitLayerIds.size).toBe(0);
  });

  // The marquee highlight preview is selection state: a selection reset (hydrate,
  // page switch, undo/redo, shared-layer pick) must not leave layers highlighted.
  it('is cleared by a selection reset', () => {
    useArtworkEditorStore.getState().setMarqueeHitLayerIds(new Set(['layer-1']));

    useArtworkEditorStore.getState().enterSharedLayerPick('layout-1');

    expect(useArtworkEditorStore.getState().marqueeHitLayerIds.size).toBe(0);
  });
});
