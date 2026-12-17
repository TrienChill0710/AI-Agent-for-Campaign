import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRuntimeAssetUrls, runtimeAssetUrl } from '../assetUrls';
import { prefetchRuntimeArtworkAssets } from '../artworkAssets';
import { loadEnabledRuntimePlugins, resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';

const listArtworkAssets = vi.hoisted(() => vi.fn());
vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));
vi.mock('@/lib/artwork/assets/listArtworkAssets', () => ({ listArtworkAssets }));

const asset = (id: number) => ({ id, media: { fileUrl: `https://s3.test/media/${id}.png` } });

describe('prefetchRuntimeArtworkAssets', () => {
  beforeEach(async () => {
    clearRuntimeAssetUrls();
    vi.stubEnv('NEXT_PUBLIC_IMAGE_DOMAINS', 'https://s3.test');
    listArtworkAssets
      .mockReset()
      .mockImplementation(async (_id: number, type: string) =>
        type === 'pattern' ? [asset(12), asset(13)] : [],
      );
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.photo-frame', version: '1.0.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  function documentWithLogo(logo: number) {
    const kind = runtimeLayerKind('acme.photo-frame');
    if (!kind) throw new Error('no kind');
    const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    return {
      pages: [{ layoutItems: [{ layers: [{ ...layer, props: { ...layer.props, logo } }] }] }],
    };
  }

  it("learns the URLs of the artwork's uploads when a runtime layer uses one", async () => {
    await prefetchRuntimeArtworkAssets(7, documentWithLogo(12));
    expect(listArtworkAssets).toHaveBeenCalledWith(7, 'pattern');
    expect(runtimeAssetUrl({ scope: 'artwork', id: 12 })).toBe('https://s3.test/media/12.png');
  });

  it('asks nothing when no runtime layer uses an upload', async () => {
    await prefetchRuntimeArtworkAssets(7, documentWithLogo(0));
    expect(listArtworkAssets).not.toHaveBeenCalled();
  });

  it('asks nothing when every upload used is known already', async () => {
    await prefetchRuntimeArtworkAssets(7, documentWithLogo(12));
    listArtworkAssets.mockClear();
    await prefetchRuntimeArtworkAssets(7, documentWithLogo(12));
    expect(listArtworkAssets).not.toHaveBeenCalled();
  });

  it('never throws when the list cannot be read', async () => {
    listArtworkAssets.mockRejectedValue(new Error('offline'));
    await expect(prefetchRuntimeArtworkAssets(7, documentWithLogo(12))).resolves.toBeUndefined();
  });
});
