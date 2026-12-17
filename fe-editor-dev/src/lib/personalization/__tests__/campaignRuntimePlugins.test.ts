import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bakeLayout } from '@makeit-pod/core/artwork/bake/bakeLayout';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { layoutItemToUpdateDto } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import type {
  CampaignOption,
  OptionSourceBindingFacet,
  OptionType,
} from '@makeit-pod/core/personalization/options/types';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { runtimeAssetUrl } from '@/lib/artwork/runtimePlugins/assetUrls';
import { fixtureFetch, withSamples } from '@/lib/artwork/runtimePlugins/__tests__/samplePlugins';
import {
  loadEnabledRuntimePlugins,
  resetRuntimePlugins,
  runtimeLayerKind,
} from '@/lib/artwork/runtimePlugins/registry';
import { clearRuntimePluginBundleCache } from '@/lib/artwork/runtimePlugins/source';
import { listDesignElementSources } from '@/lib/personalization/designElements';
import { applyPreviewLayerStates, listPreviewSources } from '@/lib/personalization/previewLayout';
import { previewLayerStateOf } from '@/lib/personalization/previewValues';

vi.mock('@/lib/artwork/layerPluginErrors', () => ({ reportLayerPluginError: vi.fn() }));

/**
 * The campaign half of runtime plugins, with real QuickJS sample plugins: what a campaign
 * lists as the artwork's design elements, what the saved layer tells be-editor to make
 * options for (`config.optionPlan`), and the option preview applying a buyer's values
 * through the plugin's own `personalization.apply`.
 *
 * - `acme.badge`: buyers change the label (BASELINE / TEXT_INPUT).
 * - `acme.photo-frame`: buyers upload the photo (PERSONALIZATION_UPLOAD / IMAGE_UPLOAD).
 * Both only when the seller turned `allowPersonalize` on: otherwise the layer is the source
 * of no option at all.
 */

const PHOTO = 'blob:http://localhost/buyer-photo';

function pluginLayer(id: string, pluginId: string, props: Record<string, unknown>) {
  const kind = runtimeLayerKind(pluginId);
  if (!kind) throw new Error(`${pluginId} is not loaded`);
  const layer = kind.createLayer({ x: 0, y: 0, zCoordinate: 1 }) as ArtworkRuntimePluginLayer;
  return { ...layer, id, props: { ...layer.props, ...props } } as ArtworkRuntimePluginLayer;
}

function boardOf(layers: unknown[]): ArtworkLayoutItem {
  return {
    id: 'board-1',
    name: 'Board',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 600,
    height: 600,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  } as unknown as ArtworkLayoutItem;
}

/** A campaign option as `optionFromSet` reads it from be-editor, bound to `layerId`. */
function option(
  layerId: string,
  type: OptionType,
  facet: OptionSourceBindingFacet,
): CampaignOption {
  return {
    id: `${layerId}-${facet}`,
    type,
    label: layerId,
    origin: facet === 'BASELINE' ? 'default' : 'personalize',
    sourceElementId: layerId,
    sourceBinding: {
      kind: 'ARTWORK_LAYER',
      artworkId: 1,
      facet,
      target: { kind: 'LAYER', layerId: 1 },
    },
    settings: {
      initialValue: '',
      capitalization: 'none',
      trimText: false,
      values: [],
      defaultValueId: null,
      initialImageEnabled: false,
      initialImage: null,
    } as unknown as CampaignOption['settings'],
  };
}

const layerById = (layout: ArtworkLayoutItem, id: string) =>
  (layout.layers ?? []).find((layer) => (layer as { id?: string }).id === id) as
    | ArtworkRuntimePluginLayer
    | undefined;

const savedConfigOf = (layer: unknown) =>
  (layoutItemToUpdateDto(artworkLayerSet, boardOf([layer]), 1).layers ?? [])[0]?.config as
    | { optionPlan?: unknown }
    | undefined;

describe('campaigns over runtime plugin layers', () => {
  beforeEach(async () => {
    await loadEnabledRuntimePlugins(
      withSamples(
        [
          { id: 'acme.badge', version: '1.1.0' },
          { id: 'acme.photo-frame', version: '1.0.0' },
        ],
        { fetcher: fixtureFetch().fetcher, base: '/runtime-plugins' },
      ),
    );
  });

  afterEach(() => {
    resetRuntimePlugins();
    clearRuntimePluginBundleCache();
  });

  describe('design elements', () => {
    it("lists plugin layers with the option type of the plugin's own baseline", () => {
      const board = boardOf([
        pluginLayer('badge', 'acme.badge', { allowPersonalize: true }),
        pluginLayer('frame', 'acme.photo-frame', { allowPersonalize: true }),
      ]);

      const sources = listDesignElementSources([board], () => null);

      expect(sources.map(({ id, type }) => ({ id, type }))).toEqual([
        { id: 'badge', type: 'text_input' },
        // No baseline (only an upload): the image swatch be-editor falls back to.
        { id: 'frame', type: 'image_vector_swatch' },
      ]);
      expect(sources.every((source) => source.placements['board-1'])).toBe(true);
    });
  });

  describe('what the saved layer tells be-editor to make options for', () => {
    it("writes the plugin's buyer options as the option plan", () => {
      expect(
        savedConfigOf(pluginLayer('frame', 'acme.photo-frame', { allowPersonalize: true })),
      ).toMatchObject({
        optionPlan: { v: 1, options: [{ facet: 'PERSONALIZATION_UPLOAD', type: 'IMAGE_UPLOAD' }] },
      });
    });

    it('writes no plan for a layer the seller did not let buyers change', () => {
      // Both samples list their options whatever `allowPersonalize`; be-editor reads only the
      // plan, so core gives no option while the plugin's `enabled` is false.
      for (const layer of [
        pluginLayer('badge', 'acme.badge', { allowPersonalize: false }),
        pluginLayer('frame', 'acme.photo-frame', { allowPersonalize: false }),
      ]) {
        expect(savedConfigOf(layer)).not.toHaveProperty('optionPlan');
      }
    });
  });

  describe('option preview', () => {
    it("applies a buyer's text through the plugin, leaving the pinned version", () => {
      const badge = pluginLayer('badge', 'acme.badge', { allowPersonalize: true, label: 'Seller' });
      const board = boardOf([badge]);
      const values: OptionPreviewValues = { 'badge-BASELINE': { text: 'Buyer' } };
      const states = previewLayerStateOf(
        board.id,
        listDesignElementSources([board], () => null),
        [option('badge', 'text_input', 'BASELINE')],
        values,
      );

      const applied = layerById(applyPreviewLayerStates(board, states, new Map()), 'badge');

      expect(applied?.props.label).toBe('Buyer');
      expect(applied?.plugin).toEqual(badge.plugin);
    });

    it("bakes a buyer's uploaded photo into the plugin layer", async () => {
      const board = boardOf([pluginLayer('frame', 'acme.photo-frame', { allowPersonalize: true })]);
      const states = previewLayerStateOf(
        board.id,
        listDesignElementSources([board], () => null),
        [option('frame', 'image_upload', 'PERSONALIZATION_UPLOAD')],
        { 'frame-PERSONALIZATION_UPLOAD': { upload: PHOTO } },
      );
      expect(listPreviewSources(board, states)).toEqual([{ src: PHOTO, mayBeVector: false }]);
      const sizes = new Map([[PHOTO, { isVector: false, size: { width: 400, height: 400 } }]]);

      const applied = applyPreviewLayerStates(board, states, sizes);
      const services = {
        fontEngine: { layoutText: () => Promise.reject(new Error('no fonts')) },
        imageSize: () => ({ width: 400, height: 400 }),
        assetUrl: runtimeAssetUrl,
      } as unknown as BakeServices;
      const { omitted, assetSources } = await bakeLayout(artworkLayerSet, applied, services);

      expect(omitted).toEqual([]);
      expect(Object.values(assetSources).map(sessionSourceUrl)).toContain(PHOTO);
    });

    it('hides a plugin layer whose option a condition hides', () => {
      const board = boardOf([pluginLayer('badge', 'acme.badge', { allowPersonalize: true })]);
      // Shown only once the buyer uploaded a photo for another option, which they did not.
      const gate = { ...option('gate', 'image_upload', 'BASELINE'), sourceElementId: 'none' };
      const badgeOption = {
        ...option('badge', 'text_input', 'BASELINE'),
        conditions: [
          { id: 'c', optionId: gate.id, operator: 'has_upload', value: '', valueIds: [] },
        ],
      } as CampaignOption;
      const states = previewLayerStateOf(
        board.id,
        listDesignElementSources([board], () => null),
        [gate, badgeOption],
        {},
      );

      expect(states.get('badge')).toEqual({ hidden: true });
      expect(layerById(applyPreviewLayerStates(board, states, new Map()), 'badge')).toBeUndefined();
    });
  });
});
