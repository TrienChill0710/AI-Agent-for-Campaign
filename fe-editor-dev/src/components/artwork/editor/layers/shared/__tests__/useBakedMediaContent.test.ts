import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBakedMediaContent } from '@/components/artwork/editor/layers/shared/useBakedMediaContent';
import { bakeImageLayer } from '@makeit-pod/core/artwork/layers/image/bake';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';

const mocks = vi.hoisted(() => ({
  loaded: new Map<string, HTMLImageElement | null>(),
  load: vi.fn(),
}));

vi.mock('@/lib/artwork/textEngine/fonts/fontEngine', () => ({ fontEngine: {} }));
vi.mock('@/lib/artwork/renderAssetImages', () => ({
  renderAssetImage: (url: string) => mocks.loaded.get(url),
  loadRenderAssetImage: mocks.load,
}));
vi.mock('@/lib/artwork/imageCache', () => ({
  getCachedImage: (url: string) => mocks.loaded.get(url) ?? undefined,
  imageSizeOf: (image?: HTMLImageElement) =>
    image ? { width: image.naturalWidth, height: image.naturalHeight } : null,
  loadImage: (url: string) =>
    mocks.loaded.get(url) ? Promise.resolve(mocks.loaded.get(url)) : Promise.reject(new Error()),
}));

const SRC = 'https://s3.test/editor/media/2/image/a.png';
const picture = { naturalWidth: 400, naturalHeight: 200 } as HTMLImageElement;
const box = { width: 100, height: 100 };

function image(src: string, sized = true): ArtworkImageLayer {
  return {
    ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0, src }),
    ...(sized ? { naturalWidth: 400, naturalHeight: 200 } : {}),
  };
}

beforeEach(() => {
  mocks.loaded.clear();
  mocks.load.mockReset();
  mocks.load.mockImplementation(async (url: string) => {
    mocks.loaded.set(url, picture);
    return picture;
  });
});

describe('useBakedMediaContent', () => {
  it('keeps the last content while a changed file loads, so the layer does not flicker', async () => {
    mocks.loaded.set(SRC, picture);
    let finish = () => {};
    mocks.load.mockImplementation(
      (url: string) =>
        new Promise((resolve) => {
          finish = () => {
            mocks.loaded.set(url, picture);
            resolve(picture);
          };
        }),
    );
    const { result, rerender } = renderHook(
      ({ src }) => useBakedMediaContent(image(src), bakeImageLayer, box),
      { initialProps: { src: SRC } },
    );
    const first = result.current.content;
    expect(result.current.status).toBe('ready');

    // A new colour or a new file: its image is not loaded yet.
    rerender({ src: 'https://s3.test/editor/media/2/image/b.png' });
    expect(result.current.status).toBe('loading');
    expect(result.current.content).toBe(first);

    finish();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.content).not.toBe(first);
  });

  it('loads the file the bake draws, then is ready with it', async () => {
    const { result } = renderHook(() => useBakedMediaContent(image(SRC), bakeImageLayer, box));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocks.load).toHaveBeenCalledWith(SRC, expect.objectContaining({ scope: 'media' }));
    expect([...(result.current.content?.assets.values() ?? [])]).toEqual([picture]);
  });

  it('bakes at the box it is given, so a resize follows at once', () => {
    mocks.loaded.set(SRC, picture);
    const { result, rerender } = renderHook(
      ({ size }) => useBakedMediaContent(image(SRC), bakeImageLayer, size),
      { initialProps: { size: box } },
    );

    rerender({ size: { width: 300, height: 100 } });

    expect(result.current.content?.placed.pixelSize).toEqual({ width: 300, height: 100 });
  });

  it('waits for a file whose size the bake needs', async () => {
    mocks.loaded.set(SRC, picture);
    const { result } = renderHook(() =>
      useBakedMediaContent(image(SRC, false), bakeImageLayer, box, SRC),
    );

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.content?.placed.spec.nodes[0]).toMatchObject({ width: 100, height: 50 });
  });

  it('fails as the render server would leave the layer out: an external URL', () => {
    const { result } = renderHook(() =>
      useBakedMediaContent(image('https://elsewhere.test/a.png'), bakeImageLayer, box),
    );

    expect(result.current).toEqual({ content: null, status: 'failed' });
  });

  it('fails when the file cannot be loaded', async () => {
    mocks.load.mockImplementation(async (url: string) => {
      mocks.loaded.set(url, null);
      return null;
    });
    const { result } = renderHook(() => useBakedMediaContent(image(SRC), bakeImageLayer, box));

    await waitFor(() => expect(result.current.status).toBe('failed'));
  });
});
