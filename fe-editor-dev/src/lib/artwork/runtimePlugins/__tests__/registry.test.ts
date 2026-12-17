import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import {
  artworkLayerSet,
  getArtworkLayerKind,
  isSelectableArtworkLayer,
} from '@/lib/artwork/layerSet';
import { reportLayerPluginError } from '@/lib/artwork/layerPluginErrors';
import {
  enabledRuntimeLayerKinds,
  loadEnabledRuntimePlugins,
  loadRuntimePluginPins,
  loadedRuntimePlugin,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '../registry';
import { setRuntimeBakeExecutor } from '../bakeLayer';
import { clearRuntimePluginBundleCache } from '../source';
import { badgeFiles, fixtureFetch, sampleApi, sampleEntry, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

const BADGE = 'plugin:acme.badge';
const reportSpy = vi.mocked(reportLayerPluginError);

function pinOf(version: '1.0.0' | '1.1.0'): RuntimePluginPin {
  const { manifest } = badgeFiles(version);
  return { id: manifest.id, version: manifest.version, sha256: manifest.bundle.sha256 };
}

describe('runtime plugin registry', () => {
  let source: ReturnType<typeof fixtureFetch>;
  let options: { fetcher: typeof fetch; base: string };

  beforeEach(() => {
    source = fixtureFetch();
    options = { fetcher: source.fetcher, base: '/runtime-plugins' };
    reportSpy.mockClear();
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('adds an enabled plugin to the layer set at its enabled version', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));

    const kind = runtimeLayerKind('acme.badge');
    expect(kind?.current.version).toBe('1.1.0');
    expect(enabledRuntimeLayerKinds()).toEqual([kind]);
    expect(artworkLayerSet.byKind(BADGE)).toBe(kind);
    expect(
      artworkLayerSet.forApiLayer({ type: 'PLUGIN', config: { pluginId: 'acme.badge' } }),
    ).toBe(kind);

    const layer = kind?.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    expect(isSelectableArtworkLayer(layer)).toBe(true);
    expect(getArtworkLayerKind(layer as never)).toBe(BADGE);
  });

  it('loads a pinned older version into the enabled kind', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    await loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options));

    const kind = runtimeLayerKind('acme.badge');
    expect(kind?.current.version).toBe('1.1.0');
    expect(kind?.hasVersion(pinOf('1.0.0'))).toBe(true);
    expect(loadedRuntimePlugin(pinOf('1.0.0'))?.manifest.version).toBe('1.0.0');
  });

  it('loads each version once', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    await Promise.all([
      loadRuntimePluginPins([pinOf('1.0.0'), pinOf('1.1.0')], withSamples([], options)),
      loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options)),
    ]);
    const bundleFetches = source.requests.filter((url) => url.endsWith('plugin.js'));
    expect(bundleFetches).toHaveLength(2);
  });

  it('keeps a disabled plugin loadable from its pins, newest pinned version current, out of the menu', async () => {
    await loadEnabledRuntimePlugins(withSamples([], options));
    await loadRuntimePluginPins([pinOf('1.0.0'), pinOf('1.1.0')], withSamples([], options));

    const kind = runtimeLayerKind('acme.badge');
    expect(kind?.current.version).toBe('1.1.0');
    expect(kind?.hasVersion(pinOf('1.0.0'))).toBe(true);
    expect(artworkLayerSet.byKind(BADGE)).toBe(kind);
    expect(enabledRuntimeLayerKinds()).toEqual([]);
  });

  it('moves a disabled plugin to a newer pinned version that loads later', async () => {
    await loadEnabledRuntimePlugins(withSamples([], options));
    await loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options));
    expect(runtimeLayerKind('acme.badge')?.current.version).toBe('1.0.0');

    await loadRuntimePluginPins([pinOf('1.1.0')], withSamples([], options));
    const kind = runtimeLayerKind('acme.badge');
    expect(kind?.current.version).toBe('1.1.0');
    expect(kind?.hasVersion(pinOf('1.0.0'))).toBe(true);
    expect(artworkLayerSet.byKind(BADGE)).toBe(kind);
    expect(enabledRuntimeLayerKinds()).toEqual([]);
  });

  it('keeps an enabled plugin at its enabled version when a newer one is pinned', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.0.0' }], options));
    await loadRuntimePluginPins([pinOf('1.1.0')], withSamples([], options));
    const kind = runtimeLayerKind('acme.badge');
    expect(kind?.current.version).toBe('1.0.0');
    expect(kind?.hasVersion(pinOf('1.1.0'))).toBe(true);
  });

  it('lets an enabled plugin whose enabled version failed follow its newest pin', async () => {
    // The shop's version (1.1.0) fails to load; the kind comes from the artwork's pins.
    const api = sampleApi();
    api.listPlugins = async () => [
      { ...sampleEntry('acme.badge', '1.1.0'), bundleUrl: '/runtime-plugins/gone.js' },
    ];
    await loadEnabledRuntimePlugins({ ...options, api });
    await loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options));
    await loadRuntimePluginPins([pinOf('1.1.0')], withSamples([], options));
    expect(runtimeLayerKind('acme.badge')?.current.version).toBe('1.1.0');
  });
  it('does not load a pin the shop has no such version for (its layers stay unknown)', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    const forged = { ...pinOf('1.0.0'), sha256: 'a'.repeat(64) };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await loadRuntimePluginPins([forged], withSamples([], options));

    expect(runtimeLayerKind('acme.badge')?.hasVersion(forged)).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('acme.badge@1.0.0'));
    warn.mockRestore();
  });
  it('reports a plugin whose bundle cannot be fetched and carries on without it', async () => {
    const api = sampleApi();
    api.listPlugins = async () => [
      { ...sampleEntry('acme.photo-frame', '1.0.0'), bundleUrl: '/runtime-plugins/gone.js' },
      sampleEntry('acme.badge', '1.1.0'),
    ];
    await loadEnabledRuntimePlugins({ ...options, api });

    expect(runtimeLayerKind('acme.photo-frame')).toBeUndefined();
    expect(runtimeLayerKind('acme.badge')).toBeDefined();
    expect(reportSpy).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'plugin:acme.photo-frame', stage: 'load' }),
    );
  });
  it('leaves out a plugin whose layer type a built-in kind already uses', async () => {
    const entry = sampleEntry('acme.badge', '1.1.0');
    const api = sampleApi();
    api.listPlugins = async () => [{ ...entry, manifest: { ...entry.manifest, type: 'TEXT' } }];
    await loadEnabledRuntimePlugins({ ...options, api });

    expect(artworkLayerSet.byKind(BADGE)).toBeUndefined();
    expect(artworkLayerSet.byKind('text')).toBeDefined();
    expect(reportSpy).toHaveBeenCalledWith(expect.objectContaining({ kind: BADGE }));
  });
  it("bakes the kind's layers with the pinned version, the bake call in the executor", async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    await loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options));
    const kind = runtimeLayerKind('acme.badge');
    if (!kind) throw new Error('no kind');
    const bake = vi.fn(async () => ({ omit: 'baked in the worker' }));
    setRuntimeBakeExecutor({ bake });
    try {
      const baker = await artworkLayerSet.loadBaker(kind);
      const layer = { ...kind.createLayer({ x: 0, y: 0, zCoordinate: 1 }), plugin: pinOf('1.0.0') };
      const context = createBakeContext(artworkLayerSet, {
        fontEngine: { layoutText: () => Promise.reject(new Error('no fonts')) } as never,
        imageSize: () => null,
      });
      await expect(baker?.(layer as never, context)).resolves.toBeNull();
      expect(bake).toHaveBeenCalledWith(
        expect.objectContaining({ version: '1.0.0' }),
        expect.any(Array),
        expect.any(Number),
      );
      expect(context.omitted).toEqual([
        expect.objectContaining({ reason: 'plugin:acme.badge: baked in the worker' }),
      ]);
    } finally {
      setRuntimeBakeExecutor(null);
    }
  });

  it('empties the layer set of runtime kinds on reset', async () => {
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    resetRuntimePlugins();
    expect(artworkLayerSet.byKind(BADGE)).toBeUndefined();
    expect(runtimeLayerKind('acme.badge')).toBeUndefined();
  });
});
