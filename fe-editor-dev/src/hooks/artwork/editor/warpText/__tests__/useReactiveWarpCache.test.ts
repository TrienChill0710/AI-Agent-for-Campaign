import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useReactiveWarpCache } from '../useReactiveWarpCache';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import { waveDragState } from '@/lib/artwork/warpText/wave/waveDragState';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { layerGroupDragState } from '@/components/artwork/editor/layers/text/artworkTextWarpHelpers';
import { measuredSizeCache, warpBoundsCache } from '@/lib/artwork/textMeasurements';

afterEach(() => {
  measuredSizeCache.clear();
  warpBoundsCache.clear();
  layerGroupDragState.active = false;
  distortDragState.active = false;
  distortDragState.activeLayerId = null;
  distortDragState.resizeActive = false;
  distortDragState.onDragEnd = null;
  waveDragState.active = false;
  waveDragState.activeLayerId = null;
  waveDragState.resizeFontSize = 0;
  waveDragState.onDragEnd = null;
  wrapDragState.active = false;
  wrapDragState.activeLayerId = null;
  wrapDragState.resizeActive = false;
  wrapDragState.onDragEnd = null;
  useArtworkEditorStore.setState({ isPanning: false });
});

describe('useReactiveWarpCache', () => {
  it('reads the caches on mount', () => {
    measuredSizeCache.set('layer-1', { width: 100, height: 50 });
    warpBoundsCache.set('layer-1', { x: 1, y: 2 });
    const { result } = renderHook(() => useReactiveWarpCache('layer-1', { x: 0, y: 0 }));

    expect(result.current.size).toEqual({ width: 100, height: 50 });
    expect(result.current.bounds).toEqual({ x: 1, y: 2 });
  });

  it('re-syncs from the caches when the store changes (box-resize updates the cache without any drag transition)', () => {
    measuredSizeCache.set('layer-1', { width: 100, height: 50 });
    warpBoundsCache.set('layer-1', { x: 1, y: 2 });
    const { result } = renderHook(() => useReactiveWarpCache('layer-1', { x: 0, y: 0 }));

    // A bounding-box resize writes the caches directly (resizeMesh →
    // setMeasuredSizeAndCache/setWarpBoundsAndCache) and commits to the store;
    // no knot-drag onDragEnd fires, so the store write is the only signal.
    act(() => {
      measuredSizeCache.set('layer-1', { width: 320, height: 140 });
      warpBoundsCache.set('layer-1', { x: 7, y: -3 });
      useArtworkEditorStore.setState({ isPanning: true });
    });

    expect(result.current.size).toEqual({ width: 320, height: 140 });
    expect(result.current.bounds).toEqual({ x: 7, y: -3 });
  });

  it('keeps identical state references when a store write does not change the caches (pan/zoom)', () => {
    measuredSizeCache.set('layer-1', { width: 100, height: 50 });
    warpBoundsCache.set('layer-1', { x: 1, y: 2 });
    const { result } = renderHook(() => useReactiveWarpCache('layer-1', { x: 0, y: 0 }));
    const { size: sizeBefore, bounds: boundsBefore } = result.current;

    act(() => {
      useArtworkEditorStore.setState({ isPanning: true });
    });

    expect(result.current.size).toBe(sizeBefore);
    expect(result.current.bounds).toBe(boundsBefore);
  });
});
