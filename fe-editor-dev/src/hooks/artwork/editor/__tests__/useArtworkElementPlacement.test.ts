import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { isArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { isArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkElementPlacement } from '@/hooks/artwork/editor/useArtworkElementPlacement';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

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

const store = () => useArtworkEditorStore.getState();
const boardLayers = () => store().layoutItems.find((item) => item.id === 'board-1')?.layers ?? [];

function placeElements() {
  return renderHook(() =>
    useArtworkElementPlacement({
      cancelTextPlacement: () => {},
      resolveInsertTargetBoard: () => board,
      viewportSize: { width: 1200, height: 800 },
    }),
  ).result.current.handleSelectElement;
}

beforeEach(() => {
  store().hydrate({
    layoutItems: [board],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
});

describe('useArtworkElementPlacement', () => {
  it('adds a star map from the menu and selects it', () => {
    const select = placeElements();
    act(() => select('starmap'));

    const [layer] = boardLayers();
    expect(layer && isArtworkStarMapLayer(layer)).toBe(true);
    expect(store().primarySelectedLayerId).toBe((layer as { id: string }).id);
  });

  it('adds a crossword from the menu', () => {
    const select = placeElements();
    act(() => select('crossword'));

    expect(boardLayers().filter(isArtworkCrosswordLayer)).toHaveLength(1);
  });

  it('places a second element of the same kind away from the first', () => {
    const select = placeElements();
    act(() => select('crossword'));
    act(() => select('crossword'));

    const [first, second] = boardLayers() as { xCoordinate: number; yCoordinate: number }[];
    expect([second.xCoordinate, second.yCoordinate]).not.toEqual([
      first.xCoordinate,
      first.yCoordinate,
    ]);
  });

  it('adds nothing for a kind without an insert entry', () => {
    const select = placeElements();
    act(() => select('text'));

    expect(boardLayers()).toHaveLength(0);
  });
});
