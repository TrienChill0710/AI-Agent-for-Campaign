import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';

import { useArtworkLayerDrag } from '@/hooks/artwork/editor/useArtworkLayerDrag';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { selectSelectedLayerIds, useArtworkEditorStore } from '@/stores/artworkEditorStore';

type Board = ArtworkLayoutItem;

function makeBoard(layers: ArtworkTextLayer[]): Board {
  return {
    id: 'layout-1',
    name: 'Layout #1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: {
      mode: 'transparent',
      customColorHex: '#000000',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#FFFFFF', opacity: 100 },
        end: { color: '#000000', opacity: 100 },
      },
    },
    layers,
  } as unknown as Board;
}

function makeGroup(x: number, y: number): Konva.Group {
  return {
    x: vi.fn(() => x),
    y: vi.fn(() => y),
    moveTo: vi.fn(),
    getLayer: () => ({ batchDraw: vi.fn() }),
  } as unknown as Konva.Group;
}

function setup({
  selectedIds,
  stageFindOne,
}: {
  selectedIds: string[];
  stageFindOne: (id: string) => Konva.Group | undefined;
}) {
  const stageRef = {
    current: {
      findOne: vi.fn(stageFindOne),
      batchDraw: vi.fn(),
    } as unknown as Konva.Stage,
  };
  const toolbarRef = { current: document.createElement('div') };
  const { result } = renderHook(() =>
    useArtworkLayerDrag({
      selectedLayerIds: selectedIds,
      stageRef,
      toolbarRef,
      meshTextLayer: null,
    }),
  );
  return { result, stageRef };
}

beforeEach(() => {
  useArtworkEditorStore.getState().hydrate({
    layoutItems: [],
    activeLayoutId: '',
    selectedLayoutIds: [],
  });
});

afterEach(() => {
  useArtworkEditorStore.getState().hydrate({
    layoutItems: [],
    activeLayoutId: '',
    selectedLayoutIds: [],
  });
});

describe('useArtworkLayerDrag — cohort decision', () => {
  it('drags SOLO when the dragged layer was not selected (isSelected=false)', () => {
    const a = createDefaultArtworkTextLayer({ x: 100, y: 100, zCoordinate: 1 });
    const b = createDefaultArtworkTextLayer({ x: 200, y: 200, zCoordinate: 2 });
    const board = makeBoard([a, b]);

    // Store still holds the PREVIOUS selection [B] (onSelect is deferred to drag end).
    useArtworkEditorStore.getState().selectLayer(board.id, b.id, 'text');

    const { result } = setup({
      selectedIds: [b.id],
      stageFindOne: (id) => makeGroup(id === a.id ? 100 : 200, id === a.id ? 100 : 200),
    });

    // Drag starts on A, which was NOT selected → cohort is [A] only, even though the
    // store still says [B]. B must NOT be carried along.
    result.current.handleLayerDragStart(a.id, false, 'text');
    result.current.handleLayerDragMove(a.id, 150, 100, 'text');

    const moveTextLayersSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'moveLayers')
      .mockImplementation(() => {});
    result.current.handleDragCommit(a.id);

    expect(moveTextLayersSpy).not.toHaveBeenCalled();
    moveTextLayersSpy.mockRestore();
  });

  it('drags the co-selected group when the dragged layer was already selected', () => {
    const a = createDefaultArtworkTextLayer({ x: 100, y: 100, zCoordinate: 1 });
    const b = createDefaultArtworkTextLayer({ x: 200, y: 200, zCoordinate: 2 });
    const board = makeBoard([a, b]);

    // Both selected; drag starts on A (isSelected=true) → cohort is [A, B]. The hook resolves
    // each layer's origin + layoutId from the store, so seed it with the board.
    useArtworkEditorStore.getState().hydrate({
      layoutItems: [board],
      activeLayoutId: board.id,
      selectedLayoutIds: [board.id],
    });
    useArtworkEditorStore.getState().appendLayerSelection(board.id, a.id, 'text');
    useArtworkEditorStore.getState().appendLayerSelection(board.id, b.id, 'text');
    const selectedIds = selectSelectedLayerIds(useArtworkEditorStore.getState());

    const { result } = setup({
      selectedIds,
      stageFindOne: (id) => {
        if (id.startsWith('layout-')) {
          return makeGroup(0, 0);
        }
        return makeGroup(id === a.id ? 100 : 200, id === a.id ? 100 : 200);
      },
    });

    result.current.handleLayerDragStart(a.id, true, 'text');
    result.current.handleLayerDragMove(a.id, 150, 200, 'text');

    const moveTextLayersSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'moveLayers')
      .mockImplementation(() => {});
    result.current.handleDragCommit(a.id);

    // B (the sibling) is moved by delta from A's origin: (150-100, 200-100) = (50, 100).
    expect(moveTextLayersSpy).toHaveBeenCalled();
    const call = moveTextLayersSpy.mock.calls[0];
    const bMove = call[1].find((m: { id: string }) => m.id === b.id);
    expect(bMove).toEqual({ id: b.id, x: 250, y: 300 });
    moveTextLayersSpy.mockRestore();
  });

  it('folds the dragged layer into the same commit as siblings (single undo entry)', () => {
    const a = createDefaultArtworkTextLayer({ x: 100, y: 100, zCoordinate: 1 });
    const b = createDefaultArtworkTextLayer({ x: 200, y: 200, zCoordinate: 2 });
    const board = makeBoard([a, b]);

    useArtworkEditorStore.getState().hydrate({
      layoutItems: [board],
      activeLayoutId: board.id,
      selectedLayoutIds: [board.id],
    });
    useArtworkEditorStore.getState().appendLayerSelection(board.id, a.id, 'text');
    useArtworkEditorStore.getState().appendLayerSelection(board.id, b.id, 'text');
    const selectedIds = selectSelectedLayerIds(useArtworkEditorStore.getState());

    const { result } = setup({
      selectedIds,
      stageFindOne: (id) => {
        if (id.startsWith('layout-')) return makeGroup(0, 0);
        return makeGroup(id === a.id ? 100 : 200, id === a.id ? 100 : 200);
      },
    });

    // Baseline commit so undo has a clean reference point.
    useArtworkEditorStore.getState().commitCanvas();

    result.current.handleLayerDragStart(a.id, true, 'text');
    result.current.handleLayerDragMove(a.id, 150, 200, 'text');

    const commitSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'commitCanvas')
      .mockImplementation(() => {});
    const moveTextLayersSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'moveLayers')
      .mockImplementation(() => {});

    // Text drag-end hands the resolved dragged move to handleDragCommit so the
    // dragged layer + siblings are moved + committed in a single store write.
    result.current.handleDragCommit(a.id, {
      layoutId: board.id,
      x: 150,
      y: 200,
      isText: true,
    });

    // A single moveLayers call groups the dragged layer AND its sibling, and a
    // single commitCanvas() records one undo entry for the whole drag.
    expect(moveTextLayersSpy).toHaveBeenCalledTimes(1);
    const movedIds = moveTextLayersSpy.mock.calls[0][1].map((m: { id: string }) => m.id);
    expect(movedIds).toContain(a.id);
    expect(movedIds).toContain(b.id);
    expect(commitSpy).toHaveBeenCalledTimes(1);

    moveTextLayersSpy.mockRestore();
    commitSpy.mockRestore();
  });

  it('commits once for a single-select drag when draggedMove is provided', () => {
    const a = createDefaultArtworkTextLayer({ x: 100, y: 100, zCoordinate: 1 });
    const board = makeBoard([a]);

    useArtworkEditorStore.getState().hydrate({
      layoutItems: [board],
      activeLayoutId: board.id,
      selectedLayoutIds: [board.id],
    });
    useArtworkEditorStore.getState().selectLayer(board.id, a.id, 'text');

    const { result } = setup({
      selectedIds: [a.id],
      stageFindOne: (id) => {
        if (id.startsWith('layout-')) return makeGroup(0, 0);
        return makeGroup(100, 100);
      },
    });

    useArtworkEditorStore.getState().commitCanvas();

    result.current.handleLayerDragStart(a.id, true, 'text');
    result.current.handleLayerDragMove(a.id, 150, 120, 'text');

    const commitSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'commitCanvas')
      .mockImplementation(() => {});
    const moveTextLayersSpy = vi
      .spyOn(useArtworkEditorStore.getState(), 'moveLayers')
      .mockImplementation(() => {});

    result.current.handleDragCommit(a.id, {
      layoutId: board.id,
      x: 150,
      y: 120,
      isText: true,
    });

    expect(moveTextLayersSpy).toHaveBeenCalledTimes(1);
    expect(commitSpy).toHaveBeenCalledTimes(1);

    moveTextLayersSpy.mockRestore();
    commitSpy.mockRestore();
  });
});
