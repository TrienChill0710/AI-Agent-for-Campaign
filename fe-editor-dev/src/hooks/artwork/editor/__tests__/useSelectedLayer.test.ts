import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const starMap = {
  ...createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 1, diameter: 100 }),
  id: 'sky',
};
const crossword = {
  ...createDefaultArtworkCrosswordLayer({ x: 0, y: 0, zCoordinate: 2 }),
  id: 'words',
};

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
  layers: [starMap, crossword],
};

beforeEach(() => {
  useArtworkEditorStore.getState().hydrate({
    layoutItems: [board],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
});

describe('useSelectedLayer', () => {
  it('returns the selected layer when it is of the asked kind', () => {
    useArtworkEditorStore.getState().selectLayer('board-1', 'sky', 'starmap');

    const { result } = renderHook(() => useSelectedLayer('starmap'));

    expect(result.current.selectedLayoutId).toBe('board-1');
    expect(result.current.selectedLayer?.id).toBe('sky');
  });

  it('returns no layer when the selected layer is of another kind', () => {
    useArtworkEditorStore.getState().selectLayer('board-1', 'words', 'crossword');

    const { result } = renderHook(() => useSelectedLayer('starmap'));

    expect(result.current.selectedLayer).toBeNull();
  });
});
