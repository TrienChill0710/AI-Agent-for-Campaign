import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { editableRuntimeLayer, editRuntimeLayerProps } from '../edit';
import {
  loadEnabledRuntimePlugins,
  loadRuntimePluginPins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { badgeFiles, fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

const pinOf = (version: '1.0.0' | '1.1.0'): RuntimePluginPin => {
  const { manifest } = badgeFiles(version);
  return { id: manifest.id, version, sha256: manifest.bundle.sha256 };
};

describe('editing a runtime plugin layer', () => {
  let kind: RuntimeLayerKind;

  beforeEach(async () => {
    const options = { fetcher: fixtureFetch().fetcher, base: '/runtime-plugins' };
    await loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options));
    await loadRuntimePluginPins([pinOf('1.0.0')], withSamples([], options));
    const found = runtimeLayerKind('acme.badge');
    if (!found) throw new Error('no kind');
    kind = found;
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  function oldLayer() {
    return {
      ...kind.createLayer({ x: 0, y: 0, zCoordinate: 1 }),
      plugin: pinOf('1.0.0'),
      props: { label: 'Old', color: '#112233', fontFamily: 'Inter' },
    };
  }

  it('shows an old layer as the current version would have it, without changing it', () => {
    const layer = oldLayer();
    const editable = editableRuntimeLayer(kind, layer);
    expect(editable).toMatchObject({
      ok: true,
      layer: { plugin: { version: '1.1.0' }, props: { label: 'Old', rings: 2 } },
    });
    expect(layer.plugin.version).toBe('1.0.0');
  });

  it('moves an old layer to the current version on its first edit', () => {
    const result = editRuntimeLayerProps(kind, oldLayer(), {
      label: 'New',
      color: '#112233',
      fontFamily: 'Inter',
      rings: 3,
    });
    expect(result).toMatchObject({
      ok: true,
      layer: { plugin: { version: '1.1.0' }, props: { label: 'New', rings: 3 } },
    });
  });

  it('refuses props the schema does not allow, saying why', () => {
    const current = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
    const result = editRuntimeLayerProps(kind, current, { ...current.props, rings: 9 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/rings/);
  });

  it('cannot edit a layer made with a newer version than the editor has', () => {
    const newer = { ...oldLayer(), plugin: { ...pinOf('1.1.0'), version: '2.0.0' } };
    const editable = editableRuntimeLayer(kind, newer);
    expect(editable.ok).toBe(false);
  });
});
