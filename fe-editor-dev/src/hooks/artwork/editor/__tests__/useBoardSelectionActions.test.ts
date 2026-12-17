import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const setActiveLayoutId = vi.fn();
const setSelectedLayoutIds = vi.fn();
const moveLayout = vi.fn();
const moveLayouts = vi.fn();

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorActions: () => ({
    setActiveLayoutId,
    setSelectedLayoutIds,
    moveLayout,
    moveLayouts,
  }),
}));

const { useBoardSelectionActions } = await import(
  '@/hooks/artwork/editor/useBoardSelectionActions'
);

type EventInit = {
  shiftKey?: boolean;
  type?: 'mousedown' | 'click' | 'dblclick';
};

function makeEvent(init: EventInit = {}) {
  return {
    shiftKey: init.shiftKey ?? false,
    type: init.type ?? 'mousedown',
  };
}

function setup(selectedLayoutIds: string[] = []) {
  const { result } = renderHook(() => useBoardSelectionActions({ selectedLayoutIds }));
  return result;
}

beforeEach(() => {
  setActiveLayoutId.mockReset();
  setSelectedLayoutIds.mockReset();
  moveLayout.mockReset();
  moveLayouts.mockReset();
});

afterEach(() => vi.clearAllMocks());

describe('useBoardSelectionActions (US-03 multi-select drag)', () => {
  describe('handleBoardSelect (pointer-down phase)', () => {
    it('adds board via setActiveLayoutId when clicking unselected board without shift', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleBoardSelect('c', makeEvent()));
      expect(setActiveLayoutId).toHaveBeenCalledWith('c');
    });

    it('does not clear multi-selection when pointer-down on already multi-selected board without shift', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleBoardSelect('a', makeEvent()));
      expect(setActiveLayoutId).not.toHaveBeenCalled();
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
    });

    it('shift-adds a new board to the selection on pointer down', () => {
      const result = setup(['a']);
      act(() => result.current.handleBoardSelect('b', makeEvent({ shiftKey: true })));
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['a', 'b'], 'b');
    });

    it('does NOT toggle-remove an already-selected board on shift pointer-down (keeps it for drag)', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleBoardSelect('a', makeEvent({ shiftKey: true })));
      expect(setSelectedLayoutIds).not.toHaveBeenCalled();
    });
  });

  describe('handleBoardClick (click phase, after pointer up)', () => {
    it('swallows the click when pointer-down already added the board (net-zero guard)', () => {
      const result = setup(['a']);
      act(() => result.current.handleBoardSelect('b', makeEvent({ shiftKey: true })));
      act(() => result.current.handleBoardClick('b', makeEvent({ shiftKey: true })));
      expect(setSelectedLayoutIds).toHaveBeenCalledTimes(1);
    });

    it('shift-toggles (removes) an already-selected board on a pure click', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleBoardClick('a', makeEvent({ shiftKey: true })));
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['b'], 'b');
    });

    it('shift-adds a new board on a pure click', () => {
      const result = setup(['a']);
      act(() => result.current.handleBoardClick('b', makeEvent({ shiftKey: true })));
      expect(setSelectedLayoutIds).toHaveBeenCalledWith(['a', 'b'], 'b');
    });

    it('reduces multi-selection to single when clicking a selected board without shift', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleBoardClick('a', makeEvent()));
      expect(setActiveLayoutId).toHaveBeenCalledWith('a');
    });
  });

  describe('handleMoveLayout', () => {
    it('calls moveLayouts when dragging a board in multi-selection', () => {
      const result = setup(['a', 'b']);
      act(() => result.current.handleMoveLayout('a', 10, 20));
      expect(moveLayouts).toHaveBeenCalledWith(['a', 'b'], 'a', 10, 20);
      expect(moveLayout).not.toHaveBeenCalled();
    });

    it('calls moveLayout for a single-selected board', () => {
      const result = setup(['a']);
      act(() => result.current.handleMoveLayout('a', 10, 20));
      expect(moveLayout).toHaveBeenCalledWith('a', 10, 20);
      expect(moveLayouts).not.toHaveBeenCalled();
    });
  });
});
