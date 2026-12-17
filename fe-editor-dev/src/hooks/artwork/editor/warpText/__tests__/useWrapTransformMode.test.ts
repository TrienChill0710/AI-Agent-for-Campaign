import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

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

const { useWrapTransformMode } = await import(
  '@/hooks/artwork/editor/warpText/useWrapTransformMode'
);

const LAYOUT = 'board-1';

function wrapPayload(mode?: 'normal' | 'transform'): ArtworkTextWrapWarpPayload {
  return { mode, preset: 'bow-tie', curve: 100, uploadedShape: null };
}

function wrapLayer(id: string, mode?: 'normal' | 'transform'): ArtworkTextLayer {
  return {
    id,
    type: 'text',
    warp: { type: 'wrap', payload: wrapPayload(mode) },
  } as unknown as ArtworkTextLayer;
}

beforeEach(() => {
  updateTextWarp.mockClear();
  commitCanvas.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useWrapTransformMode (US-07D)', () => {
  describe('setWrapMode (AC8)', () => {
    it('writes the new mode through updateTextWarp and commits', () => {
      const layer = wrapLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: layer }),
      );

      act(() => result.current.setWrapMode('transform'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          type: 'wrap',
          payload: expect.objectContaining({ mode: 'transform', preset: 'bow-tie' }),
        }),
      );
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('uses the payload override when provided', () => {
      const layer = wrapLayer('l1', 'normal');
      const override: ArtworkTextWrapWarpPayload = {
        mode: 'normal',
        preset: 'arch',
        curve: 80,
        uploadedShape: null,
      };
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: layer }),
      );

      act(() => result.current.setWrapMode('transform', override));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          payload: expect.objectContaining({ preset: 'arch', curve: 80, mode: 'transform' }),
        }),
      );
    });

    it('is a no-op when there is no selected wrap layer', () => {
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [], wrapTextLayer: null }),
      );

      act(() => result.current.setWrapMode('transform'));

      expect(updateTextWarp).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('auto-exit on deselection (AC2, EC-09)', () => {
    it('exits transform mode when a transform layer loses selection', () => {
      const layer = wrapLayer('l1', 'transform');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: sel }),
        { initialProps: { sel: layer as ArtworkTextLayer | null } },
      );

      expect(updateTextWarp).not.toHaveBeenCalled();

      act(() => rerender({ sel: null }));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
      );
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('does nothing on deselection if the layer was not in transform mode', () => {
      const layer = wrapLayer('l1', 'normal');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: sel }),
        { initialProps: { sel: layer as ArtworkTextLayer | null } },
      );

      act(() => rerender({ sel: null }));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does not clobber a panel-driven exit for the same layer (two-click bug)', () => {
      // Start in transform mode; hook stores the exiting payload.
      const transformLayer = wrapLayer('l1', 'transform');
      (transformLayer.warp.payload as ArtworkTextWrapWarpPayload).preset = 'bow-tie';
      const panelExitedLayer = wrapLayer('l1', 'normal');
      (panelExitedLayer.warp.payload as ArtworkTextWrapWarpPayload).preset = 'arch';

      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useWrapTransformMode({
            layoutId: LAYOUT,
            layoutLayers: [transformLayer],
            wrapTextLayer: sel,
          }),
        { initialProps: { sel: transformLayer as ArtworkTextLayer | null } },
      );

      // Panel picks a new preset and exits transform mode for the same layer.
      act(() => rerender({ sel: panelExitedLayer }));

      // Hook must NOT overwrite the panel's new preset with the stale payload.
      expect(updateTextWarp).not.toHaveBeenCalled();
    });
  });

  describe('exitTransformBeforeEdit (EC-07)', () => {
    it('exits transform mode for a layer currently in transform mode', () => {
      const layer = wrapLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
      );
    });

    it('does nothing for a layer not in transform mode', () => {
      const layer = wrapLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does nothing for an unknown layer id', () => {
      const layer = wrapLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useWrapTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], wrapTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('nope'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });
  });
});
