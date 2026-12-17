import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useMountAfterCameraSettles } from '../useMountAfterCameraSettles';

describe('useMountAfterCameraSettles', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    useArtworkEditorStore.setState({ isCameraAnimating: false, buyerPreviewOrigin: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns ready on the next frame when no camera animation runs', () => {
    const { result } = renderHook(() => useMountAfterCameraSettles());
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersToNextFrame());
    expect(result.current).toBe(true);
  });

  it('waits for a camera animation started after mount to end', () => {
    const { result } = renderHook(() => useMountAfterCameraSettles());
    // The enter animation starts in a parent effect after the preview mounts.
    act(() => useArtworkEditorStore.getState().setIsCameraAnimating(true));
    act(() => vi.advanceTimersToNextFrame());
    expect(result.current).toBe(false);

    act(() => useArtworkEditorStore.getState().setIsCameraAnimating(false));
    expect(result.current).toBe(true);
  });

  it('is ready at once when a buyer preview is already open', () => {
    useArtworkEditorStore.setState({ buyerPreviewOrigin: { x: 10, y: 20 } });
    const { result } = renderHook(() => useMountAfterCameraSettles());
    expect(result.current).toBe(true);
  });

  it('stays ready when a later camera animation runs', () => {
    const { result } = renderHook(() => useMountAfterCameraSettles());
    act(() => vi.advanceTimersToNextFrame());
    act(() => useArtworkEditorStore.getState().setIsCameraAnimating(true));
    expect(result.current).toBe(true);
  });
});
