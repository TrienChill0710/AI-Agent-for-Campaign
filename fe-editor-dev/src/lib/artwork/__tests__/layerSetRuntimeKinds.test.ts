import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import { PLUGIN_API_VERSION } from '@makeit-pod/core/artwork/plugin/version';
import {
  artworkLayerSet,
  artworkLayerSetVersion,
  installRuntimeLayerKinds,
  subscribeArtworkLayerSet,
} from '@/lib/artwork/layerSet';

/** A runtime kind as far as `createLayerSet` looks at it. */
function fakeKind(id: string, type: string): RuntimeLayerKind {
  return {
    kind: `plugin:${id}`,
    type,
    idPrefix: `plugin-${id}`,
    isLayer: (layer: unknown): layer is never => (layer as { type?: string })?.type === type,
    extraComparatorFields: ['plugin', 'props'],
    apiType: 'PLUGIN',
    wire: { shape: { props: true } },
    apiVersion: PLUGIN_API_VERSION,
    fromApi: () => {
      throw new Error('unused');
    },
    toApi: () => ({}),
    load: () => ({ bake: () => null }),
  } as unknown as RuntimeLayerKind;
}

describe('installRuntimeLayerKinds', () => {
  afterEach(() => {
    installRuntimeLayerKinds([]);
  });

  it('serves the runtime kinds through the same artworkLayerSet object', () => {
    const before = artworkLayerSet;
    const badge = fakeKind('acme.badge', 'ACME_BADGE');
    expect(installRuntimeLayerKinds([badge])).toEqual([badge]);

    expect(artworkLayerSet).toBe(before);
    expect(artworkLayerSet.byKind('plugin:acme.badge')).toBe(badge);
    expect(artworkLayerSet.byType('ACME_BADGE')).toBe(badge);
    expect(artworkLayerSet.definitions).toContain(badge);
    expect(artworkLayerSet.byKind('text')).toBeDefined();
  });

  it('leaves out a kind the set refuses and returns the ones it took', () => {
    const badge = fakeKind('acme.badge', 'ACME_BADGE');
    const clash = fakeKind('acme.clash', 'TEXT');
    const onRefused = vi.fn();
    expect(installRuntimeLayerKinds([clash, badge], onRefused)).toEqual([badge]);
    expect(artworkLayerSet.byKind('plugin:acme.clash')).toBeUndefined();
    expect(onRefused).toHaveBeenCalledWith(clash, expect.any(Error));
  });

  it('tells subscribers when the kinds change', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeArtworkLayerSet(listener);
    const version = artworkLayerSetVersion();
    installRuntimeLayerKinds([fakeKind('acme.badge', 'ACME_BADGE')]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(artworkLayerSetVersion()).toBe(version + 1);
    unsubscribe();
    installRuntimeLayerKinds([]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
