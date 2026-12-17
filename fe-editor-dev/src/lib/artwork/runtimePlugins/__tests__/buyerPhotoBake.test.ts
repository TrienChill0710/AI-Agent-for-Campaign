import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import { runtimeAssetUrl } from '../assetUrls';
import { bakeRuntimeLayer } from '../bakeLayer';
import { applyRuntimeBuyerValues } from '../personalize';
import {
  loadEnabledRuntimePlugins,
  loadedRuntimePlugin,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

describe("baking a buyer's uploaded photo", () => {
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

  it('draws the photo from its session path, which the editor maps back to the local file', async () => {
    const kind = runtimeLayerKind('acme.photo-frame');
    if (!kind) throw new Error('no kind');
    const alias = sessionSourceAlias('blob:http://localhost/photo-3');
    const applied = applyRuntimeBuyerValues(
      kind,
      kind.createLayer({ x: 0, y: 0, zCoordinate: 1 }),
      {
        images: { PERSONALIZATION_UPLOAD: { src: alias, width: 400, height: 400 } },
      },
    );
    if (!applied.ok) throw new Error(applied.error);
    const plugin = loadedRuntimePlugin(applied.layer.plugin);
    if (!plugin) throw new Error('not loaded');

    const context = createBakeContext(artworkLayerSet, {
      fontEngine: { layoutText: () => Promise.reject(new Error('no fonts')) } as never,
      imageSize: (src) => (src === alias ? { width: 400, height: 400 } : null),
      assetUrl: runtimeAssetUrl,
    });
    const node = await bakeRuntimeLayer(applied.layer, context, plugin);

    expect(Object.values(context.assets.sources)).toEqual([alias]);
    const drawn = JSON.stringify(node);
    expect(drawn).toContain('"kind":"image"');
    // The 400×400 photo contain-fitted in the 300×240 frame's opening (8% border).
    expect(drawn).toContain('"width":201.6');
  });
});
