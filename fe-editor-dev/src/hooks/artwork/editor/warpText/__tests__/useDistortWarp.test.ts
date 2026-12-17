import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EnvelopeBox } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';

// measureText/useFontReady are stubbed so the hook runs deterministically without fonts.
let fontReady = true;
const measureTextMock = vi.fn();

vi.mock('@/lib/artwork/warpText/textMeasure', () => ({
  measureText: (text: string, ...rest: unknown[]) => measureTextMock(text, ...rest),
}));

vi.mock('@/hooks/artwork/editor/warpText/useFontReady', () => ({
  useFontReady: () => fontReady,
}));

const { useWarpTextDistort } = await import('@/hooks/artwork/editor/warpText/useDistortWarp');

const envelope = { x: 0, y: 0, width: 200, height: 40 } as unknown as EnvelopeBox;

function baseOptions() {
  return {
    text: 'AB',
    envelope,
    fontSize: 20,
    fontFamily: 'Inter',
  };
}

beforeEach(() => {
  fontReady = true;
  measureTextMock.mockReturnValue({ widths: [10, 10], totalWidth: 20 });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useWarpTextDistort', () => {
  it('returns an empty, not-ready result while fonts are loading', () => {
    fontReady = false;
    const { result } = renderHook(() => useWarpTextDistort(baseOptions()));

    expect(result.current.isReady).toBe(false);
    expect(result.current.characters).toEqual([]);
    expect(result.current.charWidths).toEqual([]);
    expect(result.current.curves).toBeNull();
    expect(result.current.charHeight).toBe(20);
    expect(measureTextMock).not.toHaveBeenCalled();
  });

  it('computes characters, widths and curves once fonts are ready', () => {
    const { result } = renderHook(() => useWarpTextDistort(baseOptions()));

    expect(result.current.isReady).toBe(true);
    expect(result.current.charWidths).toEqual([10, 10]);
    expect(result.current.characters).toHaveLength(2);
    expect(result.current.curves).not.toBeNull();
    expect(result.current.renderOffset).toEqual({ x: 0, y: 0 });
    expect(measureTextMock).toHaveBeenCalledWith('AB', 20, 'Inter', 0);
  });

  it('produces a bounding box with positive dimensions for non-empty text', () => {
    const { result } = renderHook(() => useWarpTextDistort(baseOptions()));
    const { boundingBox } = result.current;
    expect(boundingBox.width).toBeGreaterThan(0);
    expect(boundingBox.height).toBeGreaterThan(0);
  });

  it('passes letterSpacing through to measureText', () => {
    renderHook(() => useWarpTextDistort({ ...baseOptions(), letterSpacing: 4 }));
    expect(measureTextMock).toHaveBeenCalledWith('AB', 20, 'Inter', 4);
  });

  it('memoizes the result across re-renders with identical options', () => {
    const options = baseOptions();
    const { result, rerender } = renderHook((props) => useWarpTextDistort(props), {
      initialProps: options,
    });
    const first = result.current;
    rerender(options);
    expect(result.current).toBe(first);
  });
});
