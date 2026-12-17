import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import { runtimeAssetUrl } from '@/lib/artwork/runtimePlugins/assetUrls';
import { fixtureFetch, withSamples } from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';

const mocks = vi.hoisted(() => ({ bakeLayout: vi.fn(), loadImage: vi.fn() }));

vi.mock('@/lib/artwork/starMap/render', () => ({ editorStarMapServices: {} }));
vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));
vi.mock('@makeit-pod/core/artwork/bake/bakeLayout', () => ({ bakeLayout: mocks.bakeLayout }));
vi.mock('@/lib/artwork/imageCache', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadImage: mocks.loadImage,
}));

describe('campaign textures of boards with runtime plugin layers', () => {
  beforeEach(async () => {
    vi.stubEnv('NEXT_PUBLIC_IMAGE_DOMAINS', 'https://cdn.test');
    mocks.loadImage.mockReset().mockResolvedValue({});
    // Stop after the bake: what matters is what it was given.
    mocks.bakeLayout.mockReset().mockRejectedValue(new Error('stop'));
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.badge', version: '1.1.0' }], {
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

  it("loads the plugin's images first and lets the bake resolve them", async () => {
    const kind = runtimeLayerKind('acme.badge');
    if (!kind) throw new Error('no kind');
    const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    const board = {
      id: '10',
      width: 500,
      height: 500,
      layers: [
        { ...layer, props: { ...layer.props, background: 'https://cdn.test/media/bg.png' } },
      ],
    } as unknown as ArtworkLayoutItem;

    await expect(renderArtworkTexture(board, { width: 100, height: 100 })).rejects.toThrow('stop');

    expect(mocks.loadImage).toHaveBeenCalledWith('https://cdn.test/media/bg.png');
    const services = mocks.bakeLayout.mock.calls[0]?.[2];
    expect(services.assetUrl).toBe(runtimeAssetUrl);
    expect(services.assetUrl({ scope: 'media', path: 'media/bg.png' })).toBe(
      'https://cdn.test/media/bg.png',
    );
  });
});
