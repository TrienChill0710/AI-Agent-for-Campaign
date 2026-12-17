import { describe, expect, it } from 'vitest';
import { isArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { isArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 600,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
};

const placement = { x: 40.4, y: 60.6, width: 250.2, height: 250.2 };

describe('layerUI', () => {
  it('has a UI for every content kind of the editor layer set', () => {
    const kinds = artworkLayerSet.definitions
      .map((definition) => definition.kind)
      .filter((kind) => kind !== 'layout');

    expect(Object.keys(layerUI).sort()).toEqual([...kinds].sort());
  });

  it('inserts a star map as a square at the placement', () => {
    const layer = layerUI.starmap.insert?.create(board, placement);

    expect(layer && isArtworkStarMapLayer(layer)).toBe(true);
    expect(layer).toMatchObject({ xCoordinate: 40, yCoordinate: 61, width: 250, height: 250 });
  });

  it('inserts a crossword as a square at the placement', () => {
    const layer = layerUI.crossword.insert?.create(board, placement);

    expect(layer && isArtworkCrosswordLayer(layer)).toBe(true);
    expect(layer).toMatchObject({ xCoordinate: 40, yCoordinate: 61, width: 250, height: 250 });
  });

  it('offers star map and crossword in the insert menu, but not the kinds added otherwise', () => {
    const insertable = Object.values(layerUI)
      .filter((ui) => ui.insert)
      .map((ui) => ui.kind as string);

    expect(insertable).toEqual(expect.arrayContaining(['crossword', 'starmap']));
    for (const kind of ['text', 'image', 'vector', 'object']) {
      expect(insertable).not.toContain(kind);
    }
  });
});

describe('Layer switcher picture', () => {
  it('is the star map itself for star maps only; every other kind keeps its icon', () => {
    const withPicture = Object.values(layerUI)
      .filter((ui) => ui.personalize?.SwitcherIcon)
      .map((ui) => ui.kind);
    expect(withPicture).toEqual(['starmap']);
  });
});
