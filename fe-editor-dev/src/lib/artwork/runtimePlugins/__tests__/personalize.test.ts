import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { applyRuntimeBuyerValues, runtimeBuyerOptions } from '../personalize';
import { loadEnabledRuntimePlugins, resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

describe('runtime plugin personalization in the editor', () => {
  let kind: RuntimeLayerKind;
  let layer: ArtworkRuntimePluginLayer;

  beforeEach(async () => {
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.badge', version: '1.1.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
    const found = runtimeLayerKind('acme.badge');
    if (!found) throw new Error('no kind');
    kind = found;
    layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('lists what the plugin offers buyers once the seller turned it on, and none before', () => {
    expect(runtimeBuyerOptions(kind, layer)).toEqual({ enabled: false, options: [] });
    const allowed = { ...layer, props: { ...layer.props, allowPersonalize: true } };
    expect(runtimeBuyerOptions(kind, allowed)).toEqual({
      enabled: true,
      options: [{ facet: 'BASELINE', type: 'TEXT_INPUT', label: 'Text', previewable: true }],
    });
  });

  it("applies the buyer's text as the storefront and the print do, keeping the pin", () => {
    const result = applyRuntimeBuyerValues(kind, layer, { texts: { BASELINE: 'Buyer' } });
    expect(result).toMatchObject({
      ok: true,
      layer: { props: { label: 'Buyer' }, plugin: layer.plugin },
    });
  });

  it('keeps the seller layer while the buyer has typed nothing', () => {
    expect(applyRuntimeBuyerValues(kind, layer, { texts: { BASELINE: '  ' } })).toEqual({
      ok: true,
      layer,
    });
  });
});

describe('photo uploads in the buyer preview', () => {
  let kind: RuntimeLayerKind;
  let layer: ArtworkRuntimePluginLayer;

  beforeEach(async () => {
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.photo-frame', version: '1.0.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
    const found = runtimeLayerKind('acme.photo-frame');
    if (!found) throw new Error('no kind');
    kind = found;
    layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('can preview an image upload', () => {
    const allowed = { ...layer, props: { ...layer.props, allowPersonalize: true } };
    expect(runtimeBuyerOptions(kind, allowed).options).toEqual([
      {
        facet: 'PERSONALIZATION_UPLOAD',
        type: 'IMAGE_UPLOAD',
        label: 'Photo upload',
        previewable: true,
      },
    ]);
  });

  it("gives the plugin the buyer's photo under its session path, with its size", () => {
    const alias = sessionSourceAlias('blob:http://localhost/photo-2');
    const result = applyRuntimeBuyerValues(kind, layer, {
      images: { PERSONALIZATION_UPLOAD: { src: alias, width: 800, height: 600 } },
    });
    expect(result).toMatchObject({ ok: true, layer: { props: { photo: alias } } });
  });
});
