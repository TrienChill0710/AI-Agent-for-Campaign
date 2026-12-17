import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionSourceAlias } from '@/lib/artwork/bakedLayerSpec';
import {
  clearRuntimeAssetUrls,
  rememberArtworkAssetUrl,
  rememberRuntimeLayerAssetUrls,
  runtimeAssetUrl,
  runtimeAssetUrlsVersion,
  subscribeRuntimeAssetUrls,
} from '../assetUrls';
import { loadEnabledRuntimePlugins, resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

describe('runtime plugin asset URLs', () => {
  beforeEach(async () => {
    clearRuntimeAssetUrls();
    vi.stubEnv('NEXT_PUBLIC_IMAGE_DOMAINS', "'https://cdn.test/,https://s3.test'");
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

  function badgeWith(props: Record<string, string>) {
    const kind = runtimeLayerKind('acme.badge');
    if (!kind) throw new Error('no kind');
    const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    return { ...layer, props: { ...layer.props, ...props } };
  }

  it("serves a pattern image field's file by the URL the layer holds", () => {
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://cdn.test/media/p/a.png?v=2' }));
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/p/a.png' })).toBe(
      'https://cdn.test/media/p/a.png?v=2',
    );
  });

  it('never serves a URL on another host, so a plugin cannot make the editor call out', () => {
    rememberRuntimeLayerAssetUrls(
      badgeWith({ background: 'https://attacker.example/media/x-secret.png' }),
    );
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/x-secret.png' })).toBeNull();
  });

  it('reads only pattern image fields, not any string the plugin put in its props', () => {
    rememberRuntimeLayerAssetUrls(badgeWith({ label: 'https://cdn.test/media/label.png' }));
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/label.png' })).toBeNull();
  });

  it('serves an artwork upload by the URL it was picked with, on a media host only', () => {
    rememberArtworkAssetUrl(12, 'https://s3.test/media/uploads/12.png');
    rememberArtworkAssetUrl(13, 'https://attacker.example/media/13.png');
    expect(runtimeAssetUrl({ scope: 'artwork', id: 12 })).toBe(
      'https://s3.test/media/uploads/12.png',
    );
    expect(runtimeAssetUrl({ scope: 'artwork', id: 13 })).toBeNull();
    expect(runtimeAssetUrl({ scope: 'artwork', id: 14 })).toBeNull();
  });

  it("serves a buyer's local photo by the session path the editor gave it", () => {
    const alias = sessionSourceAlias('blob:http://localhost/photo-1');
    // The bake keeps the alias; the editor loads the blob behind it (`sessionSourceUrl`).
    expect(runtimeAssetUrl({ scope: 'media', path: alias })).toBe(alias);
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/session/s99999' })).toBeNull();
  });

  it('tells subscribers when it learns a new URL, not when it hears one again', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRuntimeAssetUrls(listener);
    const before = runtimeAssetUrlsVersion();
    rememberArtworkAssetUrl(20, 'https://s3.test/media/20.png');
    rememberArtworkAssetUrl(20, 'https://s3.test/media/20.png');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(runtimeAssetUrlsVersion()).toBe(before + 1);
    unsubscribe();
  });

  it('does not report a known file again when its URL changes (no flip-flop re-bakes)', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRuntimeAssetUrls(listener);
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://cdn.test/media/x.png?v=1' }));
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://cdn.test/media/x.png?v=2' }));
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://cdn.test/media/x.png?v=1' }));
    expect(listener).toHaveBeenCalledTimes(1);
    // The latest URL is the one served.
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/x.png' })).toBe(
      'https://cdn.test/media/x.png?v=1',
    );
    unsubscribe();
  });

  it('takes only URLs under the media base URLs when they are configured', () => {
    vi.stubEnv('NEXT_PUBLIC_MEDIA_BASE_URLS', "'https://s3.test/editor/media/'");
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://s3.test/editor/media/a.png' }));
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/a.png' })).toBe(
      'https://s3.test/editor/media/a.png',
    );
    // Same host, outside the media folder: an API path a plugin wants the editor to call.
    rememberRuntimeLayerAssetUrls(badgeWith({ background: 'https://s3.test/api/x/media/b.png' }));
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/b.png' })).toBeNull();
    rememberRuntimeLayerAssetUrls(
      badgeWith({ background: 'https://s3.test/editor/media/../../api/media/c.png' }),
    );
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/c.png' })).toBeNull();
  });

  it("never takes a URL on the editor's own origin, whose requests carry the user's cookies", () => {
    vi.stubEnv('NEXT_PUBLIC_IMAGE_DOMAINS', `https://cdn.test,${window.location.origin}`);
    rememberRuntimeLayerAssetUrls(
      badgeWith({ background: `${window.location.origin}/api/media/own.png` }),
    );
    expect(runtimeAssetUrl({ scope: 'media', path: 'media/own.png' })).toBeNull();
  });

  it('has no URL for a catalog entry', () => {
    expect(runtimeAssetUrl({ scope: 'catalog', catalog: 'vector', id: 1 })).toBeNull();
  });
});
