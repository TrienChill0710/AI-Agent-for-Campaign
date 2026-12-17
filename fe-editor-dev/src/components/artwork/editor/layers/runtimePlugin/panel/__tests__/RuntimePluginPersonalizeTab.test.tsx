import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { fixtureFetch, withSamples } from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';

const selected = vi.hoisted(() => ({
  kind: undefined as RuntimeLayerKind | undefined,
  layer: null as ArtworkRuntimePluginLayer | null,
}));
vi.mock('../useSelectedRuntimeLayer', () => ({
  useSelectedRuntimeLayer: () => ({ layoutId: 'board', ...selected }),
}));
vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

const { RuntimePluginPersonalizeTab } = await import('../RuntimePluginPersonalize');

/** The real `acme.badge` sample in QuickJS, its label offered to buyers when allowed. */
async function selectBadge(allowPersonalize: boolean) {
  await loadEnabledRuntimePlugins(
    withSamples([{ id: 'acme.badge', version: '1.1.0' }], {
      fetcher: fixtureFetch().fetcher,
      base: '/runtime-plugins',
    }),
  );
  const kind = runtimeLayerKind('acme.badge');
  if (!kind) throw new Error('acme.badge is not loaded');
  const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 });
  selected.kind = kind;
  selected.layer = { ...layer, props: { ...layer.props, allowPersonalize } };
}

beforeEach(() => {
  selected.kind = undefined;
  selected.layer = null;
});

afterEach(() => {
  resetRuntimePlugins();
  clearRuntimePluginBundleCache();
});

describe('RuntimePluginPersonalizeTab', () => {
  it('tells the seller where to turn personalization on while it is off', async () => {
    await selectBadge(false);

    render(<RuntimePluginPersonalizeTab />);

    expect(
      screen.getByText(
        'Buyers cannot change this layer. Turn it on in the Badge settings of the Design tab.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Buyers can change')).not.toBeInTheDocument();
  });

  it('lists what buyers can change once it is on', async () => {
    await selectBadge(true);

    render(<RuntimePluginPersonalizeTab />);

    expect(screen.getByText('Buyers can change')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('Text');
    expect(screen.getByText('Buyers see these options on the storefront.')).toBeInTheDocument();
  });

  it('says the options could not be read when the plugin fails', () => {
    // A plugin whose hook throws, as the bridge reports a bad return value.
    selected.kind = {
      current: { name: 'Broken' },
      personalization: {
        enabled: () => true,
        options: () => {
          throw new Error('personalization.options: not a list of { facet, type }');
        },
        apply: (layer: unknown) => layer,
      },
    } as unknown as RuntimeLayerKind;
    selected.layer = {
      id: 'broken-1',
      plugin: { id: 'acme.broken', version: '1.0.0', sha256: 'a'.repeat(64) },
      props: {},
      width: 100,
      height: 100,
    } as unknown as ArtworkRuntimePluginLayer;

    render(<RuntimePluginPersonalizeTab />);

    expect(screen.getByText("This layer's buyer options could not be read.")).toBeInTheDocument();
  });
});
