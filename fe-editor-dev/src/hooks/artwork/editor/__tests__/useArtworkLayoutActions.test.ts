import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LAYOUT_CREATION_BLOCKED_TOAST } from '@/constants/artworkEditor.constants';

// --- mocks ---------------------------------------------------------------
const addNewLayout = vi.fn();
const focusLayout = vi.fn();
const focusLayouts = vi.fn();
vi.mock('@/hooks/artwork/editor/useAddNewLayout', () => ({
  useAddNewLayout: () => ({ addNewLayout, focusLayout, focusLayouts }),
}));

const duplicateLayouts = vi.fn();
const arrangeLayouts = vi.fn();
const deleteLayouts = vi.fn();
const commitCanvas = vi.fn();
const undo = vi.fn();
const redo = vi.fn();
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorActions: () => ({ duplicateLayouts, arrangeLayouts, deleteLayouts }),
  useArtworkEditorStore: {
    getState: () => ({ commitCanvas, undo, redo }),
  },
}));

const toastWarn = vi.fn();
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { warn: (...a: unknown[]) => toastWarn(...a) },
}));

const { useArtworkLayoutActions } = await import('@/hooks/artwork/editor/useArtworkLayoutActions');

// --- helpers -------------------------------------------------------------
function setup(opts: { selectedLayoutIds?: string[]; onAfterCreateLayout?: () => void } = {}) {
  const viewportRef = { current: null } as React.RefObject<HTMLDivElement | null>;
  const { result } = renderHook(() =>
    useArtworkLayoutActions({
      viewportRef,
      setCamera: vi.fn(),
      selectedLayoutIds: opts.selectedLayoutIds ?? [],
      onAfterCreateLayout: opts.onAfterCreateLayout,
    }),
  );
  return result;
}

beforeEach(() => {
  addNewLayout.mockReset();
  focusLayout.mockReset();
  focusLayouts.mockReset();
  duplicateLayouts.mockReset();
  arrangeLayouts.mockReset();
  deleteLayouts.mockReset();
  commitCanvas.mockReset();
  undo.mockReset();
  redo.mockReset();
  toastWarn.mockReset();
});

afterEach(() => vi.clearAllMocks());

describe('useArtworkLayoutActions', () => {
  describe('handleCreateLayout', () => {
    it('creates, runs the after-create callback and commits on success', () => {
      addNewLayout.mockReturnValue('new-id');
      const onAfterCreateLayout = vi.fn();
      const result = setup({ onAfterCreateLayout });

      act(() => result.current.handleCreateLayout('src-id', 'right'));

      expect(addNewLayout).toHaveBeenCalledWith('src-id', 'right');
      expect(onAfterCreateLayout).toHaveBeenCalledTimes(1);
      expect(commitCanvas).toHaveBeenCalledTimes(1);
      expect(toastWarn).not.toHaveBeenCalled();
    });

    it('warns and does not commit when creation is blocked (empty id)', () => {
      addNewLayout.mockReturnValue('');
      const onAfterCreateLayout = vi.fn();
      const result = setup({ onAfterCreateLayout });

      act(() => result.current.handleCreateLayout());

      expect(toastWarn).toHaveBeenCalledWith(LAYOUT_CREATION_BLOCKED_TOAST);
      expect(onAfterCreateLayout).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('handleDeleteSelectedLayouts', () => {
    it('deletes, focuses the next active layout and commits', () => {
      deleteLayouts.mockReturnValue('next-active');
      const result = setup();

      act(() => result.current.handleDeleteSelectedLayouts(['a', 'b']));

      expect(deleteLayouts).toHaveBeenCalledWith(['a', 'b']);
      expect(focusLayout).toHaveBeenCalledWith('next-active');
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('does not focus when delete returns no next-active id', () => {
      deleteLayouts.mockReturnValue(undefined);
      const result = setup();
      act(() => result.current.handleDeleteSelectedLayouts(['a']));
      expect(focusLayout).not.toHaveBeenCalled();
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('is a no-op for an empty selection', () => {
      const result = setup();
      act(() => result.current.handleDeleteSelectedLayouts([]));
      expect(deleteLayouts).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('handleArrangeLayouts', () => {
    it('arranges the selected ids in the given mode and commits', () => {
      const result = setup({ selectedLayoutIds: ['a', 'b', 'c'] });
      act(() => result.current.handleArrangeLayouts('grid'));
      expect(arrangeLayouts).toHaveBeenCalledWith(['a', 'b', 'c'], 'grid');
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('centres the camera on the arranged layouts after arranging them', () => {
      const result = setup({ selectedLayoutIds: ['a', 'b'] });
      act(() => result.current.handleArrangeLayouts('horizontal'));
      expect(focusLayouts).toHaveBeenCalledWith(['a', 'b']);
      expect(arrangeLayouts.mock.invocationCallOrder[0]).toBeLessThan(
        focusLayouts.mock.invocationCallOrder[0],
      );
    });
  });

  describe('handleDuplicateSelectedLayouts', () => {
    it('duplicates, focuses the new layouts and commits', () => {
      duplicateLayouts.mockReturnValue(['dup1', 'dup2']);
      const result = setup();
      act(() => result.current.handleDuplicateSelectedLayouts(['a', 'b']));
      expect(duplicateLayouts).toHaveBeenCalledWith(['a', 'b']);
      expect(focusLayouts).toHaveBeenCalledWith(['dup1', 'dup2']);
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('is a no-op for an empty selection', () => {
      const result = setup();
      act(() => result.current.handleDuplicateSelectedLayouts([]));
      expect(duplicateLayouts).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('undo / redo', () => {
    it('focuses the restored active layout after undo', () => {
      undo.mockReturnValue({ activeLayoutId: 'restored' });
      const result = setup();
      act(() => result.current.handleUndo());
      expect(focusLayout).toHaveBeenCalledWith('restored');
    });

    it('does not focus after undo when the snapshot has no active layout', () => {
      undo.mockReturnValue(undefined);
      const result = setup();
      act(() => result.current.handleUndo());
      expect(focusLayout).not.toHaveBeenCalled();
    });

    it('focuses the restored active layout after redo', () => {
      redo.mockReturnValue({ activeLayoutId: 'redone' });
      const result = setup();
      act(() => result.current.handleRedo());
      expect(focusLayout).toHaveBeenCalledWith('redone');
    });
  });

  describe('layout cap pass-through', () => {
    it('does nothing on cap-block (null) — the store already toasted and no commit runs', () => {
      addNewLayout.mockReturnValue(null);
      const onAfterCreateLayout = vi.fn();
      const result = setup({ onAfterCreateLayout });

      act(() => result.current.handleCreateLayout());

      expect(onAfterCreateLayout).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
      expect(toastWarn).not.toHaveBeenCalled();
    });
  });
});
