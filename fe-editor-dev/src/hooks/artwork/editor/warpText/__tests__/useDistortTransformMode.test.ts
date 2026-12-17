import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

// Mock the store: the hook only ever touches getState().updateTextWarp /
// commitCanvas, plus the isArtworkTextLayer guard.
const updateTextWarp = vi.fn();
const commitCanvas = vi.fn();

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({ updateTextWarp, commitCanvas }),
  },
}));

vi.mock('@makeit-pod/core/artwork/layers/text/schema', () => ({
  isArtworkTextLayer: (l: { type?: string }) => l?.type === 'text',
}));

const { useDistortTransformMode } = await import(
  '@/hooks/artwork/editor/warpText/useDistortTransformMode'
);

const LAYOUT = 'board-1';

function distortPayload(mode?: 'normal' | 'transform'): ArtworkTextDistortWarpPayload {
  return {
    mode,
    topLeft: { x: 0, y: 0 },
    topMid: { point: { x: 5, y: 0 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
    topRight: { x: 10, y: 0 },
    bottomLeft: { x: 0, y: 10 },
    bottomMid: { point: { x: 5, y: 10 }, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 } },
    bottomRight: { x: 10, y: 10 },
  };
}

function distortLayer(id: string, mode?: 'normal' | 'transform'): ArtworkTextLayer {
  return {
    id,
    type: 'text',
    warp: { type: 'distort', payload: distortPayload(mode) },
  } as unknown as ArtworkTextLayer;
}

beforeEach(() => {
  updateTextWarp.mockClear();
  commitCanvas.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useDistortTransformMode', () => {
  describe('setDistortMode', () => {
    it('writes the new mode through updateTextWarp and commits', () => {
      const layer = distortLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useDistortTransformMode({
          layoutId: LAYOUT,
          layoutLayers: [layer],
          distortTextLayer: layer,
        }),
      );

      act(() => result.current.setDistortMode('transform'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          type: 'distort',
          payload: expect.objectContaining({ mode: 'transform' }),
        }),
      );
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('uses the payload override when provided', () => {
      const layer = distortLayer('l1', 'normal');
      const override = distortPayload('normal');
      override.topRight = { x: 99, y: 0 };
      const { result } = renderHook(() =>
        useDistortTransformMode({
          layoutId: LAYOUT,
          layoutLayers: [layer],
          distortTextLayer: layer,
        }),
      );

      act(() => result.current.setDistortMode('transform', override));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          payload: expect.objectContaining({ topRight: { x: 99, y: 0 }, mode: 'transform' }),
        }),
      );
    });

    it('is a no-op when there is no selected distort layer', () => {
      const { result } = renderHook(() =>
        useDistortTransformMode({ layoutId: LAYOUT, layoutLayers: [], distortTextLayer: null }),
      );

      act(() => result.current.setDistortMode('transform'));

      expect(updateTextWarp).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('auto-exit on deselection (AC6)', () => {
    it('exits transform mode when a transform layer loses selection', () => {
      const layer = distortLayer('l1', 'transform');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useDistortTransformMode({
            layoutId: LAYOUT,
            layoutLayers: [layer],
            distortTextLayer: sel,
          }),
        { initialProps: { sel: layer as ArtworkTextLayer | null } },
      );

      // While selected + in transform mode, nothing is written (just stashed in the ref).
      expect(updateTextWarp).not.toHaveBeenCalled();

      // Deselect → effect should auto-save back to 'normal'.
      act(() => rerender({ sel: null }));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
      );
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('does nothing on deselection if the layer was not in transform mode', () => {
      const layer = distortLayer('l1', 'normal');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useDistortTransformMode({
            layoutId: LAYOUT,
            layoutLayers: [layer],
            distortTextLayer: sel,
          }),
        { initialProps: { sel: layer as ArtworkTextLayer | null } },
      );

      act(() => rerender({ sel: null }));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does not clobber the payload when the SAME layer leaves transform via an explicit edit', () => {
      // Two-click bug regression: Reset / preset edits write mode:'normal' themselves;
      // the auto-exit effect must NOT re-apply the stale transform payload over them.
      const transformLayer = distortLayer('l1', 'transform');
      const editedLayer = distortLayer('l1', 'normal');

      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer }) =>
          useDistortTransformMode({ layoutId: LAYOUT, layoutLayers: [sel], distortTextLayer: sel }),
        { initialProps: { sel: transformLayer } },
      );

      // Simulate the section writing the same layer to normal via an explicit edit.
      act(() => rerender({ sel: editedLayer }));

      expect(updateTextWarp).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('exitTransformBeforeEdit (EC-05)', () => {
    it('exits transform mode for a layer currently in transform mode', () => {
      const layer = distortLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useDistortTransformMode({
          layoutId: LAYOUT,
          layoutLayers: [layer],
          distortTextLayer: layer,
        }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
      );
    });

    it('does nothing for a layer not in transform mode', () => {
      const layer = distortLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useDistortTransformMode({
          layoutId: LAYOUT,
          layoutLayers: [layer],
          distortTextLayer: layer,
        }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does nothing for an unknown layer id', () => {
      const layer = distortLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useDistortTransformMode({
          layoutId: LAYOUT,
          layoutLayers: [layer],
          distortTextLayer: layer,
        }),
      );

      act(() => result.current.exitTransformBeforeEdit('does-not-exist'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });
  });
});
