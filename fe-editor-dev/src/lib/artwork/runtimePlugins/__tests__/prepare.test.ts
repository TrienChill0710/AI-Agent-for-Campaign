import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { responseToPages } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import {
  ensureEnabledRuntimePlugins,
  prepareRuntimePluginsFor,
  resetRuntimePluginPreparation,
} from '../prepare';
import { resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { badgeFiles, fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

/** An artwork response with one board holding a saved `acme.badge@version` layer. */
function artworkWithBadge(version: '1.0.0' | '1.1.0') {
  const { manifest } = badgeFiles(version);
  return {
    id: 7,
    name: 'Artwork',
    pages: [{ id: 1, name: 'Page 1', sortOrder: 0 }],
    layouts: [
      {
        id: 10,
        pageId: 1,
        name: 'Layout #1',
        isCanvas: false,
        xCoordinate: 0,
        yCoordinate: 0,
        zCoordinate: 0,
        width: 500,
        height: 500,
        layers: [
          {
            id: 99,
            type: 'PLUGIN',
            xCoordinate: 10,
            yCoordinate: 20,
            zCoordinate: 1,
            width: 240,
            height: 240,
            rotation: 0,
            opacity: 100,
            config: {
              pluginId: 'acme.badge',
              pluginVersion: version,
              pluginSha256: manifest.bundle.sha256,
              props: manifest.defaults,
            },
          },
        ],
      },
    ],
  };
}

const layersOf = (artwork: ReturnType<typeof artworkWithBadge>) =>
  responseToPages(artworkLayerSet, artwork as never)[0]?.layoutItems.find(
    (layout) => layout.id === '10',
  )?.layers ?? [];

describe('prepareRuntimePluginsFor', () => {
  let options: ReturnType<typeof withSamples> & { fetcher: typeof fetch };

  beforeEach(() => {
    // The shop's plugins: acme.badge at 1.1.0.
    options = {
      ...withSamples([{ id: 'acme.badge', version: '1.1.0' }]),
      fetcher: fixtureFetch().fetcher,
    };
  });

  afterEach(() => {
    resetRuntimePluginPreparation();
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('loads the enabled plugins once', async () => {
    const fetcher = vi.fn(options.fetcher);
    await Promise.all([
      ensureEnabledRuntimePlugins({ ...options, fetcher }),
      ensureEnabledRuntimePlugins({ ...options, fetcher }),
    ]);
    expect(runtimeLayerKind('acme.badge')?.current.version).toBe('1.1.0');
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('plugin.js'))).toHaveLength(1);
  });

  it('makes a pinned layer loadable before the artwork is read', async () => {
    const artwork = artworkWithBadge('1.0.0');
    // Before: the pinned version is not loaded, so the layer stays an unknown kind.
    const [unknown] = layersOf(artwork);
    expect(unknown).toMatchObject({ type: 'UNKNOWN_KIND' });
    expect(artworkLayerSet.isSelectable(unknown)).toBe(false);

    await prepareRuntimePluginsFor([artwork], options);

    const [layer] = layersOf(artwork);
    expect(artworkLayerSet.isSelectable(layer)).toBe(true);
    expect(layer).toMatchObject({ type: 'ACME_BADGE', plugin: { version: '1.0.0' } });
  });

  it('reads pins from every value given and ignores missing ones', async () => {
    const draftLayer = { ...badgeFiles('1.0.0').manifest };
    await prepareRuntimePluginsFor(
      [
        undefined,
        {
          pages: [
            {
              layoutItems: [
                {
                  layers: [
                    {
                      type: 'ACME_BADGE',
                      plugin: {
                        id: draftLayer.id,
                        version: draftLayer.version,
                        sha256: draftLayer.bundle.sha256,
                      },
                      props: {},
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      options,
    );
    expect(
      runtimeLayerKind('acme.badge')?.hasVersion({
        id: draftLayer.id,
        version: draftLayer.version,
        sha256: draftLayer.bundle.sha256,
      }),
    ).toBe(true);
  });
});
