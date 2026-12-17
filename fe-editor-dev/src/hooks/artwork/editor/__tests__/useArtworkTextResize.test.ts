import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { textResizeDragState } from '@/lib/artwork/textResizeDragState';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { useArtworkTextResize } from '@/hooks/artwork/editor/warpText/useArtworkTextResize';

function setup() {
  const layer = { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id: 't1' };
  return renderHook(() =>
    useArtworkTextResize({
      layoutId: 'layout-1',
      layer,
      isDistortWarp: false,
      isWaveWarp: false,
      isWrapWarp: false,
      isMeshWarp: false,
      padLeft: 8,
      padRight: 8,
      padTop: 8,
      padBottom: 8,
      warpBoundsRef: { current: { x: 0, y: 0 } },
      measuredSizeRef: { current: { width: 100, height: 20 } },
      setWarpBounds: vi.fn(),
      setMeasuredSize: vi.fn(),
      bumpRender: vi.fn(),
      onSelect: vi.fn(),
    }),
  );
}

describe('useArtworkTextResize shared resize flag', () => {
  beforeEach(() => {
    textResizeDragState.active = false;
  });

  it('raises the flag while the item owns the resize', () => {
    const { result } = setup();

    act(() => result.current.handleTransformStart());

    expect(textResizeDragState.active).toBe(true);
    expect(result.current.isResizingRef.current).toBe(true);
  });

  it('clears the flag when its own resize ends', () => {
    const { result } = setup();

    act(() => result.current.handleTransformStart());
    act(() => result.current.handleTransformEnd());

    expect(textResizeDragState.active).toBe(false);
    expect(result.current.isResizingRef.current).toBe(false);
  });

  it('clears the flag when the item unmounts mid-resize', () => {
    const { result, unmount } = setup();

    act(() => result.current.handleTransformStart());
    unmount();

    expect(textResizeDragState.active).toBe(false);
  });

  it('leaves a group resize flag alone when an unrelated item unmounts', () => {
    textResizeDragState.active = true;
    const { unmount } = setup();

    unmount();

    expect(textResizeDragState.active).toBe(true);
  });
});
