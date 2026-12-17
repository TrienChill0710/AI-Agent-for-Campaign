import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { useBakedBuyerPreview, withSessionSources } from '../useBakedBuyerPreview';

const renderArtworkTexture = vi.fn();
vi.mock('@/lib/artwork/artworkTexture', () => ({
  renderArtworkTexture: (...args: unknown[]) => renderArtworkTexture(...args),
}));

const layer = (fields: Record<string, unknown>) => fields as unknown as ArtworkPersistedLayer;
const layout = { id: 'board', width: 100, height: 100, layers: [] } as unknown as ArtworkLayoutItem;
const size = { width: 200, height: 200 };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('withSessionSources', () => {
  it('aliases sources that are no stored file, in groups too, and maps them back', () => {
    const [upload, stored, group] = withSessionSources([
      layer({ id: 'a', src: 'blob:http://localhost/upload' }),
      layer({ id: 'b', src: 'media/artwork/a.png' }),
      layer({ id: 'g', layers: [layer({ id: 'c', src: 'data:image/png;base64,AAAA' })] }),
    ]) as unknown as Record<string, unknown>[];

    expect(upload.src).toMatch(/^media\/session\//);
    expect(sessionSourceUrl(upload.src as string)).toBe('blob:http://localhost/upload');
    expect(stored.src).toBe('media/artwork/a.png');
    const [child] = group.layers as Record<string, unknown>[];
    expect(sessionSourceUrl(child.src as string)).toBe('data:image/png;base64,AAAA');
  });

  it('keeps layers that need no alias as they are', () => {
    const layers = [layer({ id: 'a', src: 'media/artwork/a.png' }), layer({ id: 't', text: 'Hi' })];

    const result = withSessionSources(layers);

    expect(result[0]).toBe(layers[0]);
    expect(result[1]).toBe(layers[1]);
  });
});

describe('useBakedBuyerPreview', () => {
  beforeEach(() => {
    renderArtworkTexture.mockReset();
  });

  it('bakes nothing until enabled', () => {
    renderHook(() => useBakedBuyerPreview(layout, [], size, false));

    expect(renderArtworkTexture).not.toHaveBeenCalled();
  });

  it('bakes the board with aliased sources at the pixel size and returns the canvas', async () => {
    const canvas = document.createElement('canvas');
    renderArtworkTexture.mockResolvedValue({ canvas });
    const layers = [layer({ id: 'a', src: 'blob:http://localhost/pick' })];

    const { result } = renderHook(() => useBakedBuyerPreview(layout, layers, size, true));
    await act(async () => {});

    const [baked, limit] = renderArtworkTexture.mock.calls[0];
    expect(limit).toEqual(size);
    expect(sessionSourceUrl(baked.layers[0].src)).toBe('blob:http://localhost/pick');
    expect(result.current).toEqual({ canvas, hasError: false });
  });

  it('runs one bake at a time and keeps only the latest request', async () => {
    const first = deferred<{ canvas: HTMLCanvasElement }>();
    const latest = { canvas: document.createElement('canvas') };
    renderArtworkTexture.mockReturnValueOnce(first.promise).mockResolvedValue(latest);
    const { result, rerender } = renderHook(
      ({ layers }) => useBakedBuyerPreview(layout, layers, size, true),
      { initialProps: { layers: [layer({ id: 'a', text: '1' })] } },
    );

    rerender({ layers: [layer({ id: 'a', text: '2' })] });
    rerender({ layers: [layer({ id: 'a', text: '3' })] });
    expect(renderArtworkTexture).toHaveBeenCalledTimes(1);

    await act(async () => {
      first.resolve({ canvas: document.createElement('canvas') });
    });

    expect(renderArtworkTexture).toHaveBeenCalledTimes(2);
    expect(renderArtworkTexture.mock.calls[1][0].layers[0].text).toBe('3');
    expect(result.current.canvas).toBe(latest.canvas);
  });

  it('reports a failed bake and keeps the earlier picture', async () => {
    const canvas = document.createElement('canvas');
    renderArtworkTexture.mockResolvedValueOnce({ canvas }).mockRejectedValueOnce(new Error('x'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result, rerender } = renderHook(
      ({ layers }) => useBakedBuyerPreview(layout, layers, size, true),
      { initialProps: { layers: [layer({ id: 'a', text: '1' })] } },
    );
    await act(async () => {});

    rerender({ layers: [layer({ id: 'a', text: '2' })] });
    await act(async () => {});

    expect(result.current).toEqual({ canvas, hasError: true });
    consoleError.mockRestore();
  });

  it('drops a waiting bake when the preview closes', async () => {
    const first = deferred<{ canvas: HTMLCanvasElement }>();
    renderArtworkTexture.mockReturnValueOnce(first.promise);
    const { rerender, unmount } = renderHook(
      ({ layers }) => useBakedBuyerPreview(layout, layers, size, true),
      { initialProps: { layers: [layer({ id: 'a', text: '1' })] } },
    );
    rerender({ layers: [layer({ id: 'a', text: '2' })] });

    unmount();
    await act(async () => {
      first.resolve({ canvas: document.createElement('canvas') });
    });

    expect(renderArtworkTexture).toHaveBeenCalledTimes(1);
  });
});
