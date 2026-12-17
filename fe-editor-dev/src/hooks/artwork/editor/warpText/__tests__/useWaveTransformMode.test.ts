import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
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

const { useWaveTransformMode } = await import(
  '@/hooks/artwork/editor/warpText/useWaveTransformMode'
);

const LAYOUT = 'board-1';

function wavePayload(mode?: 'normal' | 'transform'): ArtworkTextWaveWarpPayload {
  return { mode, preset: 'wave', curve: 50 };
}

function waveLayer(id: string, mode?: 'normal' | 'transform'): ArtworkTextLayer {
  return {
    id,
    type: 'text',
    warp: { type: 'wave', payload: wavePayload(mode) },
  } as unknown as ArtworkTextLayer;
}

beforeEach(() => {
  updateTextWarp.mockClear();
  commitCanvas.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useWaveTransformMode', () => {
  describe('setWaveMode', () => {
    it('writes the new mode through updateTextWarp and commits', () => {
      const layer = waveLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: layer }),
      );

      act(() => result.current.setWaveMode('transform'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          type: 'wave',
          payload: expect.objectContaining({ mode: 'transform', preset: 'wave' }),
        }),
      );
      expect(commitCanvas).toHaveBeenCalledTimes(1);
    });

    it('uses the payload override when provided', () => {
      const layer = waveLayer('l1', 'normal');
      const override: ArtworkTextWaveWarpPayload = { mode: 'normal', preset: 'arch', curve: 80 };
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: layer }),
      );

      act(() => result.current.setWaveMode('transform', override));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({
          payload: expect.objectContaining({ preset: 'arch', curve: 80, mode: 'transform' }),
        }),
      );
    });

    it('is a no-op when there is no selected wave layer', () => {
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [], waveTextLayer: null }),
      );

      act(() => result.current.setWaveMode('transform'));

      expect(updateTextWarp).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('auto-exit on deselection (AC6)', () => {
    it('exits transform mode when a transform layer loses selection', () => {
      const layer = waveLayer('l1', 'transform');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: sel }),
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
      const layer = waveLayer('l1', 'normal');
      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer | null }) =>
          useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: sel }),
        { initialProps: { sel: layer as ArtworkTextLayer | null } },
      );

      act(() => rerender({ sel: null }));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does not clobber the payload when the SAME layer leaves transform via an explicit edit', () => {
      // Two-click bug regression: selecting a preset writes mode:'normal' itself; the
      // auto-exit effect must NOT re-apply the stale transform payload over that edit.
      const transformLayer = waveLayer('l1', 'transform');
      const editedLayer = {
        id: 'l1',
        type: 'text',
        warp: { type: 'wave', payload: { mode: 'normal', preset: 'arch', curve: 50 } },
      } as unknown as ArtworkTextLayer;

      const { rerender } = renderHook(
        ({ sel }: { sel: ArtworkTextLayer }) =>
          useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [sel], waveTextLayer: sel }),
        { initialProps: { sel: transformLayer } },
      );

      // Simulate selectPreset switching the same layer to normal with a new preset.
      act(() => rerender({ sel: editedLayer }));

      expect(updateTextWarp).not.toHaveBeenCalled();
      expect(commitCanvas).not.toHaveBeenCalled();
    });
  });

  describe('exitTransformBeforeEdit (EC-07)', () => {
    it('exits transform mode for a layer currently in transform mode', () => {
      const layer = waveLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).toHaveBeenCalledWith(
        LAYOUT,
        'l1',
        expect.objectContaining({ payload: expect.objectContaining({ mode: 'normal' }) }),
      );
    });

    it('does nothing for a layer not in transform mode', () => {
      const layer = waveLayer('l1', 'normal');
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('l1'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });

    it('does nothing for an unknown layer id', () => {
      const layer = waveLayer('l1', 'transform');
      const { result } = renderHook(() =>
        useWaveTransformMode({ layoutId: LAYOUT, layoutLayers: [layer], waveTextLayer: layer }),
      );

      act(() => result.current.exitTransformBeforeEdit('nope'));

      expect(updateTextWarp).not.toHaveBeenCalled();
    });
  });
});
