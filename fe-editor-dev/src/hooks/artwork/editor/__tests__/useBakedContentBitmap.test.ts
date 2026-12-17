import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';
import { useBakedContentBitmap } from '../useBakedContentBitmap';

const rasterise = vi.hoisted(() => vi.fn());
vi.mock('@/lib/artwork/rasteriseBakedContent', () => ({ rasteriseBakedContent: rasterise }));

/** Square content of `size` units; the hook only reads `placed.pixelSize`. */
const contentOf = (size: number) =>
  ({ placed: { pixelSize: { width: size, height: size } } }) as unknown as BakedLayerContent;

beforeEach(() => {
  rasterise.mockReset();
  // jsdom has no 2D canvas: a fresh element per call is enough to tell bitmaps apart.
  rasterise.mockImplementation((_content, width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  });
});

/** Every value the hook returned, in render order. */
function renderBitmap(initial: BakedLayerContent | null) {
  const seen: (HTMLCanvasElement | null)[] = [];
  const view = renderHook(
    ({ content }) => {
      const bitmap = useBakedContentBitmap(content, 100, 1);
      seen.push(bitmap);
      return bitmap;
    },
    { initialProps: { content: initial } },
  );
  return { ...view, seen };
}

describe('useBakedContentBitmap', () => {
  it('swaps content without a blank frame in between', () => {
    const { result, rerender, seen } = renderBitmap(contentOf(1000));
    const first = result.current;
    expect(first).not.toBeNull();

    const from = seen.length;
    rerender({ content: contentOf(1000) });
    expect(result.current).not.toBe(first);
    // Old bitmap until the new one is painted, never null.
    expect(seen.slice(from)).not.toContain(null);
  });

  it('drops the bitmap when the baker omits the layer (QR content too long)', () => {
    const { result, rerender } = renderBitmap(contentOf(1000));
    const stale = result.current as HTMLCanvasElement;

    rerender({ content: null });
    expect(result.current).toBeNull();
    // The old canvas memory is given back.
    expect(stale.width).toBe(0);
    expect(stale.height).toBe(0);
  });

  it('shows the code again once the content bakes again', () => {
    const { result, rerender } = renderBitmap(contentOf(1000));
    rerender({ content: null });
    rerender({ content: contentOf(1000) });
    expect(result.current).not.toBeNull();
  });

  it('starts empty with no content and rasterises nothing', () => {
    const { result } = renderBitmap(null);
    expect(result.current).toBeNull();
    expect(rasterise).not.toHaveBeenCalled();
  });
});
