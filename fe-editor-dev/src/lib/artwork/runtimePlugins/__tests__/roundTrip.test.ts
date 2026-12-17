import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { responseToPages } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import { layoutItemToUpdateDto } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { editRuntimeLayerProps } from '../edit';
import { prepareRuntimePluginsFor, resetRuntimePluginPreparation } from '../prepare';
import { resetRuntimePlugins, runtimeLayerKind } from '../registry';
import { clearRuntimePluginBundleCache } from '../source';
import { fixtureFetch, withSamples } from './samplePlugins';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

/**
 * The editor half of #704's end-to-end check, without the backend (be-editor#146): the layer
 * the editor saves is the `PLUGIN` layer core's spec describes, and reading that payload back
 * (as the backend returns it) gives the same layer, version pinned.
 */

function boardWith(layer: unknown): ArtworkLayoutItem {
  return {
    id: '10',
    name: 'Layout #1',
    xCoordinate: 0,
    yCoordinate: 0,
    zCoordinate: 1,
    width: 500,
    height: 500,
    background: {
      mode: 'transparent',
      customColorHex: '#FFFFFF',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#FFFFFF', opacity: 100 },
        end: { color: '#999999', opacity: 100 },
      },
    },
    layers: [layer],
  } as unknown as ArtworkLayoutItem;
}

/** The saved layout as the backend would return it: ids given, everything else kept. */
function asResponse(dto: ReturnType<typeof layoutItemToUpdateDto>) {
  return {
    id: 7,
    name: 'Artwork',
    pages: [{ id: 1, name: 'Page 1', sortOrder: 0 }],
    layouts: [
      {
        ...dto,
        id: 10,
        pageId: 1,
        layers: (dto.layers ?? []).map((layer, index) => ({ ...layer, id: 900 + index })),
      },
    ],
  };
}

const readBack = (response: ReturnType<typeof asResponse>) =>
  responseToPages(artworkLayerSet, response as never)[0]?.layoutItems.find(
    (layout) => layout.id === '10',
  )?.layers?.[0];

describe('saving and reopening a runtime plugin layer', () => {
  let kind: RuntimeLayerKind;
  // The shop's plugins: acme.badge at 1.1.0.
  const options = () => ({
    ...withSamples([{ id: 'acme.badge', version: '1.1.0' }]),
    fetcher: fixtureFetch().fetcher,
  });

  beforeEach(async () => {
    await prepareRuntimePluginsFor([], options());
    const found = runtimeLayerKind('acme.badge');
    if (!found) throw new Error('no kind');
    kind = found;
  });

  afterEach(() => {
    resetRuntimePluginPreparation();
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  it('saves the PLUGIN layer core describes: pin and props in config, with the option plan', () => {
    const layer = kind.createLayer({ x: 20, y: 30, zCoordinate: 1 });
    const allowed = editRuntimeLayerProps(kind, layer, {
      ...layer.props,
      label: 'Saved',
      allowPersonalize: true,
    });
    if (!allowed.ok) throw new Error(allowed.error);
    const [saved] =
      layoutItemToUpdateDto(artworkLayerSet, boardWith(allowed.layer), 1).layers ?? [];

    expect(saved).toMatchObject({
      type: 'PLUGIN',
      xCoordinate: 20,
      yCoordinate: 30,
      width: 240,
      height: 240,
      config: {
        pluginId: 'acme.badge',
        pluginVersion: '1.1.0',
        pluginSha256: kind.current.bundle.sha256,
        props: {
          label: 'Saved',
          color: '#112233',
          fontFamily: 'Inter',
          rings: 2,
          allowPersonalize: true,
        },
        optionPlan: { v: 1, options: [{ facet: 'BASELINE', type: 'TEXT_INPUT' }] },
      },
    });
  });

  it('reopens what it saved as the same layer, at the version it pinned', async () => {
    const layer = { ...kind.createLayer({ x: 20, y: 30, zCoordinate: 1 }), rotation: 12 };
    const response = asResponse(layoutItemToUpdateDto(artworkLayerSet, boardWith(layer), 1));
    await prepareRuntimePluginsFor([response], options());
    expect(readBack(response)).toMatchObject({
      type: 'ACME_BADGE',
      xCoordinate: 20,
      yCoordinate: 30,
      rotation: 12,
      plugin: layer.plugin,
      props: layer.props,
    });
  });

  it('reopens a layer saved with an older version at that version, and moves it on its first edit', async () => {
    const response = asResponse(
      layoutItemToUpdateDto(
        artworkLayerSet,
        boardWith(kind.createLayer({ x: 0, y: 0, zCoordinate: 1 })),
        1,
      ),
    );
    // As if saved by an editor that had 1.0.0: its pin and props.
    const old = (await import('./samplePlugins')).badgeFiles('1.0.0').manifest;
    const saved = response.layouts[0]?.layers[0] as { config: Record<string, unknown> };
    saved.config = {
      ...saved.config,
      pluginVersion: '1.0.0',
      pluginSha256: old.bundle.sha256,
      props: { label: 'Old', color: '#112233', fontFamily: 'Inter' },
    };

    await prepareRuntimePluginsFor([response], options());
    const reopened = readBack(response) as Parameters<typeof editRuntimeLayerProps>[1];
    expect(reopened.plugin.version).toBe('1.0.0');

    // Saved again untouched: still 1.0.0, so the print does not change.
    const [resaved] = layoutItemToUpdateDto(artworkLayerSet, boardWith(reopened), 1).layers ?? [];
    expect(resaved?.config).toMatchObject({ pluginVersion: '1.0.0', props: { label: 'Old' } });

    const edited = editRuntimeLayerProps(kind, reopened, {
      label: 'New',
      color: '#112233',
      fontFamily: 'Inter',
      rings: 3,
    });
    expect(edited).toMatchObject({ ok: true, layer: { plugin: { version: '1.1.0' } } });
  });
});
