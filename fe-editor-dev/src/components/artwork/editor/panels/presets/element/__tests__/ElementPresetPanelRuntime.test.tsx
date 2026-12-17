import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ElementPresetPanel from '@/components/artwork/editor/panels/presets/element/ElementPresetPanel';
import {
  badgeFiles,
  fixtureFetch,
  withSamples,
} from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  loadRuntimePluginPins,
  resetRuntimePlugins,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

const options = () => ({ fetcher: fixtureFetch().fetcher, base: '/runtime-plugins' });

describe('ElementPresetPanel with runtime plugins', () => {
  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('offers an enabled runtime kind by its manifest name, once it has loaded', async () => {
    const onSelectElement = vi.fn();
    render(<ElementPresetPanel onClose={() => {}} onSelectElement={onSelectElement} />);
    expect(screen.queryByRole('button', { name: 'Badge' })).toBeNull();

    await act(() =>
      loadEnabledRuntimePlugins(withSamples([{ id: 'acme.badge', version: '1.1.0' }], options())),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Badge' }));
    expect(onSelectElement).toHaveBeenCalledWith('plugin:acme.badge');
  });

  it('does not offer a plugin that is only loaded for the layers that pin it', async () => {
    const { manifest } = badgeFiles('1.0.0');
    await loadEnabledRuntimePlugins(withSamples([], options()));
    await loadRuntimePluginPins(
      [{ id: manifest.id, version: manifest.version, sha256: manifest.bundle.sha256 }],
      withSamples([], options()),
    );
    render(<ElementPresetPanel onClose={() => {}} onSelectElement={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Badge' })).toBeNull();
  });
});
