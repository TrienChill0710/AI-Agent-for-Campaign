import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { reportLayerPluginError } from '@/lib/artwork/layerPluginErrors';
import { runtimeAssetUrl } from '../assetUrls';
import { setRuntimeBakeExecutor } from '../bakeLayer';
import { sessionSourceAlias, sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { applyRuntimeBuyerValues } from '../personalize';
import {
  bakeRuntimeLayerContent,
  isRuntimeBakeComplete,
  loadRuntimeLayerContent,
  peekRuntimeLayerContent,
  runtimeContentKey,
} from '../content';
import { loadEnabledRuntimePlugins, resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));
/**
 * The editor's image cache, as these tests see it: `bakeLayerContent` loads a bake's images
 * for painting before it returns, which fills the cache `imageSize` reads (as the real
 * `loadRenderSpecAssets` → `loadImage` does), when the image can be loaded.
 */
const imageCache = vi.hoisted(() => ({ sized: new Set<string>(), loads: true }));
vi.mock('@/lib/artwork/renderSpecAssets', () => ({
  loadRenderSpecAssets: async (_spec: unknown, sources: Record<string, string>) => {
    if (imageCache.loads) for (const url of Object.values(sources)) imageCache.sized.add(url);
    return new Map();
  },
}));

const services: BakeServices = {
  fontEngine: { layoutText: () => Promise.reject(new Error('no fonts')) } as never,
  imageSize: () => null,
};
const servicesWithAssets: BakeServices = { ...services, assetUrl: runtimeAssetUrl };

describe('bakeRuntimeLayerContent', () => {
  let layer: ArtworkRuntimePluginLayer;

  beforeEach(async () => {
    vi.mocked(reportLayerPluginError).mockClear();
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.badge', version: '1.1.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
    const kind = runtimeLayerKind('acme.badge');
    if (!kind) throw new Error('no kind');
    layer = { ...kind.createLayer({ x: 50, y: 60, zCoordinate: 1 }), width: 120, height: 80 };
  });

  afterEach(() => {
    setRuntimeBakeExecutor(null);
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('bakes the layer in its own box, unplaced', async () => {
    const result = await bakeRuntimeLayerContent({ ...layer, rotation: 30 }, { services });
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    expect(result.content.placed.pixelSize).toEqual({ width: 120, height: 80 });
  });

  it("reports the plugin's reason when it leaves the layer out", async () => {
    setRuntimeBakeExecutor({ bake: async () => ({ omit: 'label too long' }) });
    await expect(bakeRuntimeLayerContent(layer, { services })).resolves.toEqual({
      status: 'omitted',
      reason: 'plugin:acme.badge: label too long',
    });
  });

  it('fails, and reports the plugin error, when the bake throws', async () => {
    setRuntimeBakeExecutor({ bake: () => Promise.reject(new Error('boom')) });
    const result = await bakeRuntimeLayerContent(layer, { services });
    expect(result).toMatchObject({ status: 'failed' });
    expect(reportLayerPluginError).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'plugin:acme.badge', stage: 'bake', layerId: layer.id }),
    );
  });

  it('fails on a node core would not accept', async () => {
    setRuntimeBakeExecutor({
      bake: async () => ({ kind: 'path', d: 'not commands', transform: [1, 0, 0, 1, 0, 0] }),
    });
    await expect(bakeRuntimeLayerContent(layer, { services })).resolves.toMatchObject({
      status: 'failed',
    });
  });

  it('fails without a kind for the layer', async () => {
    const stranger = { ...layer, plugin: { ...layer.plugin, id: 'acme.nobody' } };
    await expect(bakeRuntimeLayerContent(stranger, { services })).resolves.toMatchObject({
      status: 'failed',
    });
  });
});

describe('images a plugin draws', () => {
  beforeEach(async () => {
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.photo-frame', version: '1.0.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  /** A frame showing a buyer photo (400×400) under a session path. */
  function framed(photo: string) {
    const kind = runtimeLayerKind('acme.photo-frame');
    if (!kind) throw new Error('no kind');
    const applied = applyRuntimeBuyerValues(
      kind,
      kind.createLayer({ x: 0, y: 0, zCoordinate: 1 }),
      {
        images: {
          PERSONALIZATION_UPLOAD: { src: sessionSourceAlias(photo), width: 400, height: 400 },
        },
      },
    );
    if (!applied.ok) throw new Error(applied.error);
    return applied.layer;
  }

  /** Services that know an image's size once it is in the (test) image cache. */
  function sizing(loads: boolean) {
    imageCache.sized.clear();
    imageCache.loads = loads;
    const loadImageSize = vi.fn(async (url: string) => {
      if (!loads) return null;
      imageCache.sized.add(sessionSourceUrl(url));
      return { width: 400, height: 400 };
    });
    const services: BakeServices = {
      ...servicesWithAssets,
      imageSize: (url) =>
        imageCache.sized.has(sessionSourceUrl(url)) ? { width: 400, height: 400 } : null,
    };
    return { services, loadImageSize };
  }

  it('loads an image it does not know the size of, then bakes again with it', async () => {
    const { services, loadImageSize } = sizing(true);
    const result = await bakeRuntimeLayerContent(framed('blob:http://localhost/p1'), {
      services,
      loadImageSize,
    });
    // Painting the first bake loaded the image; the size it lacked is known for the second.
    expect(result).toMatchObject({ status: 'ready', complete: true });
    // Contain-fitted in the 300×240 frame's opening, not stretched to fill it.
    expect(JSON.stringify(result)).toContain('"width":201.6');
  });

  it('does not keep a bake whose images are not all there, so the next one tries again', async () => {
    const { services, loadImageSize } = sizing(false);
    const layer = framed('blob:http://localhost/p2');
    const options = { services, loadImageSize };
    await expect(loadRuntimeLayerContent(layer, options)).resolves.toMatchObject({
      status: 'ready',
      complete: false,
    });
    expect(peekRuntimeLayerContent(runtimeContentKey(layer))).toBeNull();
    await loadRuntimeLayerContent(layer, options);
    expect(loadImageSize).toHaveBeenCalledTimes(2);
  });
});

describe('isRuntimeBakeComplete', () => {
  const sized: BakeServices = { ...services, imageSize: () => ({ width: 1, height: 1 }) };
  const contextWith = (entries: Record<string, object>, sources: Record<string, string>) =>
    ({ assets: { entries, sources } }) as never;

  it('is complete when every image has a source with a known size', () => {
    expect(isRuntimeBakeComplete(contextWith({ a: { scope: 'media' } }, { a: 'u' }), sized)).toBe(
      true,
    );
    expect(isRuntimeBakeComplete(contextWith({ a: { scope: 'media' } }, {}), sized)).toBe(false);
    expect(
      isRuntimeBakeComplete(contextWith({ a: { scope: 'media' } }, { a: 'u' }), services),
    ).toBe(false);
  });

  it('does not wait for a catalog image, which the editor never has a URL for', () => {
    expect(
      isRuntimeBakeComplete(
        contextWith({ c: { scope: 'catalog', catalog: 'vector', id: 1 } }, {}),
        sized,
      ),
    ).toBe(true);
  });
});

describe('runtimeContentKey', () => {
  const base = {
    plugin: { id: 'acme.badge', version: '1.1.0', sha256: 'a'.repeat(64) },
    props: { label: 'Hi' },
    width: 100,
    height: 50,
    xCoordinate: 0,
    yCoordinate: 0,
    rotation: 0,
  } as unknown as ArtworkRuntimePluginLayer;

  it('changes with what the bake draws: pin, props and size', () => {
    const key = runtimeContentKey(base);
    expect(runtimeContentKey({ ...base, props: { label: 'Ho' } })).not.toBe(key);
    expect(runtimeContentKey({ ...base, width: 101 })).not.toBe(key);
    expect(runtimeContentKey({ ...base, plugin: { ...base.plugin, version: '1.0.0' } })).not.toBe(
      key,
    );
  });

  it('ignores where the layer sits: moving or rotating never re-bakes', () => {
    const moved: ArtworkRuntimePluginLayer = {
      ...base,
      xCoordinate: 40,
      yCoordinate: 9,
      rotation: 45,
    };
    expect(runtimeContentKey(moved)).toBe(runtimeContentKey(base));
  });
});
