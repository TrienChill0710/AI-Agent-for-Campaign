import { describe, expect, it } from 'vitest';
import { bakeLayout } from '@makeit-pod/core/artwork/bake/bakeLayout';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import type {
  CampaignOption,
  OptionSourceBindingFacet,
  OptionType,
} from '@makeit-pod/core/personalization/options/types';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';
import { listDesignElementSources } from '@/lib/personalization/designElements';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import {
  applyPreviewLayerStates,
  listPreviewSources,
  type PreviewSourceSizes,
} from '@/lib/personalization/previewLayout';
import { previewLayerStateOf } from '@/lib/personalization/previewValues';

const text = createDefaultArtworkTextLayer({ id: 'txt', x: 0, y: 0, zCoordinate: 1 });
const placeholder = {
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 2, src: 'seller.png' }),
  id: 'img',
  config: { placeholder: true },
};
const vectorPlaceholder = createDefaultArtworkVectorLayer({
  id: 'vec',
  x: 0,
  y: 0,
  zCoordinate: 3,
  src: 'seller.svg',
  config: { placeholder: true },
});
const qrcode: ArtworkQrcodeLayer = (() => {
  const layer = createDefaultArtworkQrcodeLayer({ id: 'qr', x: 0, y: 0, zCoordinate: 4 });
  return {
    ...layer,
    qrcode: {
      ...layer.qrcode,
      content: 'https://seller.example',
      personalize: { enabled: true, link: true, uploadImage: true },
    },
  };
})();

const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 400,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [text, placeholder, vectorPlaceholder, qrcode],
};
const sources = listDesignElementSources([board], () => null);

function option(
  layerId: string,
  type: OptionType,
  facet: OptionSourceBindingFacet,
  settings: Partial<CampaignOption['settings']> = {},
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
      ...settings,
    } as CampaignOption['settings'],
  };
}

const statesFor = (options: CampaignOption[], values: OptionPreviewValues) =>
  previewLayerStateOf(board.id, sources, options, values);

const layerById = (layout: ArtworkLayoutItem, id: string) =>
  (layout.layers ?? []).find((layer) => 'id' in layer && layer.id === id);

describe('campaign option preview', () => {
  it('gathers each layer buyer values by the facet of their option', () => {
    const states = statesFor(
      [
        option('qr', 'text_input', 'BASELINE'),
        option('qr', 'image_upload', 'PERSONALIZATION_UPLOAD'),
      ],
      {
        'qr-BASELINE': { text: 'https://buyer.example' },
        'qr-PERSONALIZATION_UPLOAD': { upload: 'blob:photo' },
      },
    );
    expect(states.get('qr')).toEqual({
      values: {
        BASELINE: { text: 'https://buyer.example' },
        PERSONALIZATION_UPLOAD: { src: 'blob:photo' },
      },
    });
  });

  it('measures every buyer source, sniffing for SVG only what a vector shows', () => {
    const states = statesFor(
      [
        option('img', 'image_upload', 'BASELINE'),
        option('vec', 'vector_upload', 'BASELINE'),
        option('qr', 'image_upload', 'PERSONALIZATION_UPLOAD'),
      ],
      {
        'img-BASELINE': { upload: 'buyer.png' },
        'vec-BASELINE': { upload: 'buyer.svg' },
        'qr-PERSONALIZATION_UPLOAD': { upload: 'blob:photo' },
      },
    );
    const bySrc = (a: { src: string }, b: { src: string }) => a.src.localeCompare(b.src);
    expect(listPreviewSources(board, states).sort(bySrc)).toEqual([
      { src: 'blob:photo', mayBeVector: false },
      { src: 'buyer.png', mayBeVector: false },
      { src: 'buyer.svg', mayBeVector: true },
    ]);
  });

  it('applies buyer values through each layer kind, plugin kinds included', () => {
    const states = statesFor(
      [
        option('txt', 'text_input', 'BASELINE'),
        option('img', 'image_upload', 'BASELINE'),
        option('vec', 'vector_upload', 'BASELINE'),
        option('qr', 'text_input', 'BASELINE'),
        option('qr', 'image_upload', 'PERSONALIZATION_UPLOAD'),
      ],
      {
        'txt-BASELINE': { text: 'Anna' },
        'img-BASELINE': { upload: 'https://cdn.example/buyer.png' },
        'vec-BASELINE': { upload: 'https://cdn.example/photo.jpg' },
        'qr-BASELINE': { text: 'https://buyer.example' },
        'qr-PERSONALIZATION_UPLOAD': { upload: 'blob:photo' },
      },
    );
    const sizes: PreviewSourceSizes = new Map([
      ['https://cdn.example/buyer.png', { isVector: false, size: { width: 30, height: 20 } }],
      ['https://cdn.example/photo.jpg', { isVector: false, size: { width: 60, height: 40 } }],
      ['blob:photo', { isVector: false, size: { width: 50, height: 50 } }],
    ]);
    const applied = applyPreviewLayerStates(board, states, sizes);

    expect(layerById(applied, 'txt')).toMatchObject({ content: { text: 'Anna' } });
    const img = layerById(applied, 'img') as { src: string };
    expect(img).toMatchObject({ naturalWidth: 30, naturalHeight: 20 });
    // An outside URL is no media path: it bakes under its session alias.
    expect(img.src).toMatch(/^media\/session\//);
    expect(sessionSourceUrl(img.src)).toBe('https://cdn.example/buyer.png');
    expect(layerById(applied, 'vec')).toMatchObject({ id: 'vec', type: 'IMAGE' });
    const qr = layerById(applied, 'qr') as ArtworkQrcodeLayer;
    expect(qr.qrcode.content).toBe('https://buyer.example');
    expect(qr.qrcode.icon).toMatchObject({ naturalWidth: 50 });
    expect(sessionSourceUrl((qr.qrcode.icon as { src: string }).src)).toBe('blob:photo');
  });

  it('keeps a QR code as the seller made it under an image swatch from an older backend', () => {
    // Before be-editor reads config.optionPlan it gives a QR code (saved as IMAGE) an image
    // swatch baseline whose item is labelled with the layer name; picking it must not encode
    // that label, though the QR code with a buyer link is a text_input element.
    const swatch = option('qr', 'image_vector_swatch', 'BASELINE', {
      values: [{ id: 'item-1', label: 'QR code', hidden: false }],
    });
    const states = statesFor([swatch], { 'qr-BASELINE': { valueId: 'item-1' } });
    const qr = layerById(
      applyPreviewLayerStates(board, states, new Map()),
      'qr',
    ) as ArtworkQrcodeLayer;
    expect(qr.qrcode.content).toBe('https://seller.example');
  });

  it('leaves out a layer whose option is hidden by its conditions', () => {
    const hidden = {
      ...option('txt', 'text_input', 'BASELINE'),
      conditions: [
        { id: 'c', optionId: 'img-BASELINE', operator: 'has_upload', value: '', valueIds: [] },
      ],
    } as CampaignOption;
    const states = statesFor([option('img', 'image_upload', 'BASELINE'), hidden], {});
    expect(layerById(applyPreviewLayerStates(board, states, new Map()), 'txt')).toBeUndefined();
  });
});

describe('baking the campaign option preview', () => {
  it('draws the buyer photo a plugin shows from a session source', async () => {
    const qrBoard = { ...board, layers: [qrcode] };
    const states = previewLayerStateOf(
      qrBoard.id,
      listDesignElementSources([qrBoard], () => null),
      [option('qr', 'image_upload', 'PERSONALIZATION_UPLOAD')],
      { 'qr-PERSONALIZATION_UPLOAD': { upload: 'blob:photo' } },
    );
    const applied = applyPreviewLayerStates(
      qrBoard,
      states,
      new Map([['blob:photo', { isVector: false, size: { width: 50, height: 50 } }]]),
    );
    const services = {
      fontEngine: { layoutText: () => Promise.reject(new Error('unused')) },
      imageSize: () => null,
    } as unknown as BakeServices;

    const { omitted, assetSources } = await bakeLayout(artworkLayerSet, applied, services);

    expect(omitted).toEqual([]);
    expect(Object.values(assetSources).map(sessionSourceUrl)).toContain('blob:photo');
  });
});

describe('star map options in the campaign preview', () => {
  const starMap = (() => {
    const layer = createDefaultArtworkStarMapLayer({ id: 'sky', x: 0, y: 0, zCoordinate: 1 });
    return {
      ...layer,
      starMap: {
        ...layer.starMap,
        personalize: {
          ...layer.starMap.personalize,
          dateLocationEnabled: true,
          styleEnabled: true,
        },
      },
    };
  })();
  const skyBoard: ArtworkLayoutItem = { ...board, id: 'board-sky', layers: [starMap] };
  const skySources = listDesignElementSources([skyBoard], () => null);
  const skyStates = (options: CampaignOption[], values: OptionPreviewValues) =>
    previewLayerStateOf(skyBoard.id, skySources, options, values);
  const search: CampaignOption = {
    ...option('sky', 'text_input', 'STAR_MAP_SEARCH'),
    unmappedApiType: 'STAR_MAP_SEARCH',
  };
  const style = option('sky', 'image_vector_swatch', 'STAR_MAP_STYLE', {
    values: [{ id: 'item-dark', label: 'Dark', value: 'dark', hidden: false }],
  });
  const buyerSky = JSON.stringify({
    date: '2024-02-29',
    location: { id: 'hn', name: 'Hanoi', lat: 21.03, lng: 105.85 },
  });

  it('sends the buyer day and place to the star map search facet', () => {
    const states = skyStates([search], { 'sky-STAR_MAP_SEARCH': { text: buyerSky } });
    expect(states.get('sky')).toEqual({
      values: {
        STAR_MAP_SEARCH: {
          date: '2024-02-29',
          location: { id: 'hn', name: 'Hanoi', lat: 21.03, lng: 105.85 },
        },
      },
    });
    const sky = layerById(applyPreviewLayerStates(skyBoard, states, new Map()), 'sky') as {
      starMap: { selectedDate: string; location: { name: string; lat: number } };
    };
    expect(sky.starMap.selectedDate).toBe('2024-02-29');
    expect(sky.starMap.location).toMatchObject({ name: 'Hanoi', lat: 21.03 });
  });

  it('keeps the seller sky while the buyer value is empty or broken', () => {
    expect(skyStates([search], { 'sky-STAR_MAP_SEARCH': { text: '' } }).get('sky')).toBeUndefined();
    expect(
      skyStates([search], { 'sky-STAR_MAP_SEARCH': { text: '{not json' } }).get('sky'),
    ).toBeUndefined();
  });

  it('sends the chosen style item value to the star map style facet', () => {
    const states = skyStates([style], { 'sky-STAR_MAP_STYLE': { valueId: 'item-dark' } });
    expect(states.get('sky')).toEqual({ values: { STAR_MAP_STYLE: { value: 'dark' } } });
  });

  it('gives a picture facet the picture of a valued item with its value', () => {
    const swatch = option('img', 'image_vector_swatch', 'PERSONALIZATION_ASSETS', {
      values: [{ id: 'item-1', label: 'Cat', value: 'cat', thumbnail: 'cat.png', hidden: false }],
    });
    const states = statesFor([swatch], { 'img-PERSONALIZATION_ASSETS': { valueId: 'item-1' } });
    expect(states.get('img')).toEqual({
      values: { PERSONALIZATION_ASSETS: { src: 'cat.png', value: 'cat' } },
    });
  });
});
