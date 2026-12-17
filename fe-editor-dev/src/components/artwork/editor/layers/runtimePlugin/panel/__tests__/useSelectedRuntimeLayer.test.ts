import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureFetch, withSamples } from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';
import { useSelectedRuntimeLayer } from '../useSelectedRuntimeLayer';

const selection = vi.hoisted(() => ({ layer: null as unknown }));
vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));
vi.mock('@/hooks/artwork/editor/useSelectedArtworkLayerOfKind', () => ({
  useSelectedArtworkLayerOfKind: () => ({
    selectedLayoutId: 'board',
    selectedLayer: selection.layer,
  }),
}));

describe('useSelectedRuntimeLayer', () => {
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

  it("does not call the plugin again when only the layer's position changes", () => {
    const kind = runtimeLayerKind('acme.badge');
    if (!kind) throw new Error('no kind');
    const upgrade = vi.spyOn(kind, 'upgrade');
    const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    selection.layer = layer;
    const { result, rerender } = renderHook(() => useSelectedRuntimeLayer());
    expect(result.current.editable).toMatchObject({ ok: true, props: layer.props });

    // A drag writes new frame fields; the plugin and props objects are the same.
    selection.layer = { ...layer, xCoordinate: 40, yCoordinate: 12 };
    rerender();
    selection.layer = { ...layer, xCoordinate: 80, yCoordinate: 24 };
    rerender();
    expect(upgrade).toHaveBeenCalledTimes(1);

    selection.layer = { ...layer, props: { ...layer.props, label: 'New' } };
    rerender();
    expect(upgrade).toHaveBeenCalledTimes(2);
  });
});
