import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadRenderAssetImage, renderAssetImage } from '@/lib/artwork/renderAssetImages';

const mocks = vi.hoisted(() => ({ svgText: vi.fn() }));
vi.mock('@/lib/artwork/vectorRasterize', () => ({ getSvgText: mocks.svgText }));

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

/** An `Image` that loads at once (jsdom never loads images), keeping the URL it was given. */
class LoadingImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  #src = '';
  get src() {
    return this.#src;
  }
  set src(value: string) {
    this.#src = value;
    queueMicrotask(() => this.onload?.());
  }
}

const markupOf = (image: HTMLImageElement | null) =>
  decodeURIComponent((image?.src ?? '').replace('data:image/svg+xml;charset=utf-8,', ''));

beforeEach(() => {
  vi.stubGlobal('Image', LoadingImage);
  mocks.svgText.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadRenderAssetImage', () => {
  it('draws an SVG normalised, with an explicit viewBox and size', async () => {
    mocks.svgText.mockResolvedValue(
      `<svg ${SVG_NS} width="3in" height="1in"><path d="M0 0h1v1z"/></svg>`,
    );
    const asset = { scope: 'media', path: 'media/a.svg', mediaType: 'image/svg+xml' } as const;

    const image = await loadRenderAssetImage('https://s3.test/media/a.svg', asset);

    expect(markupOf(image)).toContain('viewBox="0 0 288 96"');
    expect(renderAssetImage('https://s3.test/media/a.svg', asset)).toBe(image);
  });

  it('replaces the fills of a single-colour vector', async () => {
    mocks.svgText.mockResolvedValue(
      `<svg ${SVG_NS} viewBox="0 0 10 10"><path fill="#123456" d="M0 0h1v1z"/></svg>`,
    );
    const asset = {
      scope: 'media',
      path: 'media/b.svg',
      mediaType: 'image/svg+xml',
      recolor: { hex: '#ff0000' },
    } as const;

    const markup = markupOf(await loadRenderAssetImage('https://s3.test/media/b.svg', asset));

    expect(markup).toContain('#ff0000');
    expect(markup).not.toContain('#123456');
  });

  it('remembers an SVG that cannot be read, so a redraw does not ask again', async () => {
    mocks.svgText.mockRejectedValue(new Error('404'));
    const asset = { scope: 'media', path: 'media/c.svg', mediaType: 'image/svg+xml' } as const;

    expect(await loadRenderAssetImage('https://s3.test/media/c.svg', asset)).toBeNull();
    expect(renderAssetImage('https://s3.test/media/c.svg', asset)).toBeNull();
    await loadRenderAssetImage('https://s3.test/media/c.svg', asset);
    expect(mocks.svgText).toHaveBeenCalledTimes(1);
  });
});
