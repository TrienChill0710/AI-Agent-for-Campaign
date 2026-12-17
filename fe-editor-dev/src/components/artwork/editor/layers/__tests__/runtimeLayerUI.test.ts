import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { layerUIForKind, layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import {
  fixtureFetch,
  sampleApi,
  sampleEntry,
  withSamples,
} from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

describe('runtime kinds in the layer UI', () => {
  beforeEach(async () => {
    await loadEnabledRuntimePlugins(
      withSamples([{ id: 'acme.badge', version: '1.1.0' }], {
        fetcher: fixtureFetch().fetcher,
        base: '/runtime-plugins',
      }),
    );
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it("gives a runtime kind's layer the shared runtime UI, named from its manifest", () => {
    const kind = runtimeLayerKind('acme.badge');
    const layer = kind?.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    const ui = layerUIOf(layer);
    expect(ui?.kind).toBe('plugin:acme.badge');
    expect(ui?.label).toBe('Badge');
    expect(ui?.CanvasItem).toBeDefined();
    expect(layerUIForKind('plugin:acme.badge')).toBe(ui);
  });

  it('inserts a layer of the current version at its default size, centred in the placement', () => {
    const ui = layerUIForKind('plugin:acme.badge');
    const layer = ui?.insert?.create({} as never, { x: 100, y: 50, width: 400, height: 300 });
    expect(layer).toMatchObject({
      type: 'ACME_BADGE',
      plugin: { id: 'acme.badge', version: '1.1.0' },
      props: { label: 'Hello', rings: 2 },
      width: 240,
      height: 240,
      xCoordinate: 180,
      yCoordinate: 80,
    });
  });

  it('shrinks the default size to fit a smaller placement, keeping its shape', () => {
    const ui = layerUIForKind('plugin:acme.badge');
    const layer = ui?.insert?.create({} as never, { x: 0, y: 0, width: 120, height: 200 });
    expect(layer).toMatchObject({ width: 120, height: 120, xCoordinate: 0, yCoordinate: 40 });
  });

  it("shows the registry's icon for the plugin in the Element menu", async () => {
    resetRuntimePlugins();
    const api = sampleApi();
    api.listPlugins = async () => [
      { ...sampleEntry('acme.badge', '1.1.0'), iconUrl: 'https://cdn.test/icons/badge.svg' },
    ];
    await loadEnabledRuntimePlugins({ fetcher: fixtureFetch().fetcher, api });
    expect(layerUIForKind('plugin:acme.badge')?.insert?.card.illustration).toBe(
      'https://cdn.test/icons/badge.svg',
    );
  });

  it('keeps the UI of built-in and build-time kinds', () => {
    expect(layerUIForKind('text')?.kind).toBe('text');
    expect(layerUIForKind('qrcode')?.kind).toBe('qrcode');
  });

  it('has no UI for a kind the set does not have', () => {
    expect(layerUIForKind('plugin:acme.nobody')).toBeUndefined();
    expect(layerUIForKind('nope')).toBeUndefined();
  });
});
