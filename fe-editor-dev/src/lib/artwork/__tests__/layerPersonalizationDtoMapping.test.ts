import { describe, expect, it } from 'vitest';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import {
  layerResponseToEditorLayer,
  objectLayersToCreateDto,
} from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import type { LayerResponseDto } from '@/lib/api/types.gen';
import {
  toCoreArtworkResponse,
  toCoreLayerResponse,
} from '@/lib/artwork/core-dto-word-search-shim';
import {
  liftLayerPersonalization,
  liftLayoutsLayerPersonalization,
} from '@/lib/artwork/layerPersonalizationDtoMapping';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

type Dto = { type?: string; config?: Record<string, unknown>; personalization?: unknown };

const qrcode = (personalize: ArtworkQrcodeLayer['qrcode']['personalize']): ArtworkQrcodeLayer => {
  const layer = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 1 });
  return { ...layer, qrcode: { ...layer.qrcode, personalize } };
};

const wordsearch = (enabled: boolean): ArtworkWordsearchLayer => {
  const layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 1 });
  return { ...layer, wordsearch: { ...layer.wordsearch, personalize: { enabled } } };
};

const wordcloud = (enabled: boolean): ArtworkWordcloudLayer => {
  const layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 1 });
  return { ...layer, wordcloud: { ...layer.wordcloud, personalize: { enabled } } };
};

/** The DTOs core builds for `layers`, before the save lifts them. */
const built = (layers: ArtworkPersistedLayer[]) =>
  objectLayersToCreateDto(artworkLayerSet, layers) as Dto[];

/** The DTOs the save sends for `layers`. */
const saved = (layers: ArtworkPersistedLayer[]) => liftLayerPersonalization(built(layers));

/** A saved DTO read back the way the editor reads a layer response. */
const reload = (dto: Dto, id = 1) =>
  layerResponseToEditorLayer(
    artworkLayerSet,
    toCoreLayerResponse({ ...dto, id } as unknown as LayerResponseDto),
  );

const personalizeKeysOf = (dto: Dto) =>
  Object.keys(dto.config ?? {}).filter((key) => key.startsWith('personalize'));

describe('personalize blocks on the layer personalization field', () => {
  it('moves QR code toggles out of config into enabled + settings and reads them back', () => {
    const personalize = { enabled: true, link: false, uploadImage: true };
    const [dto] = saved([qrcode(personalize)]);

    expect(personalizeKeysOf(dto)).toEqual([]);
    expect(dto.personalization).toEqual({
      enabled: true,
      settings: { link: false, uploadImage: true },
    });
    expect((reload(dto) as ArtworkQrcodeLayer).qrcode.personalize).toEqual(personalize);
  });

  it('sends a switched-off Word Search explicitly and reads it back off', () => {
    const [dto] = saved([wordsearch(false)]);

    expect(personalizeKeysOf(dto)).toEqual([]);
    expect(dto.personalization).toEqual({ enabled: false });
    expect((reload(dto) as ArtworkWordsearchLayer).wordsearch.personalize).toEqual({
      enabled: false,
    });
  });

  it('round-trips a switched-off Word Cloud', () => {
    const [dto] = saved([wordcloud(false)]);

    expect(personalizeKeysOf(dto)).toEqual([]);
    expect(dto.personalization).toEqual({ enabled: false });
    expect((reload(dto) as ArtworkWordcloudLayer).wordcloud.personalize).toEqual({
      enabled: false,
    });
  });

  it('still reads toggles saved in config before the move', () => {
    const qr = { enabled: true, link: true, uploadImage: true };
    const [legacyQr, legacyWs] = built([qrcode(qr), wordsearch(false)]);

    expect(legacyQr.personalization).toBeUndefined();
    expect((reload(legacyQr) as ArtworkQrcodeLayer).qrcode.personalize).toEqual(qr);
    expect((reload(legacyWs) as ArtworkWordsearchLayer).wordsearch.personalize).toEqual({
      enabled: false,
    });
  });

  it('moves the star map personalize block onto the personalization field and reads it back', () => {
    const layer = createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 1 });
    const [dto] = saved([layer]);

    expect(dto.type).toBe('STAR_MAP');
    expect(dto.personalization).toMatchObject({ enabled: true });
    expect(personalizeKeysOf(dto)).toEqual([]);
    expect(reload(dto)).toMatchObject({ starMap: { personalize: layer.starMap.personalize } });
  });

  it('prefers the personalization field over a stale copy left in config', () => {
    const [dto] = saved([qrcode({ enabled: false, link: false, uploadImage: false })]);
    const stale = { ...dto, config: { ...dto.config, personalizeEnabled: true } };

    expect((reload(stale) as ArtworkQrcodeLayer).qrcode.personalize.enabled).toBe(false);
  });

  it('lifts and lowers plugin layers nested in a group', () => {
    const personalize = { enabled: true, link: true, uploadImage: false };
    const group = {
      id: 'group-1',
      type: 'OBJECT',
      mode: 'object',
      objectRole: 'group',
      xCoordinate: 0,
      yCoordinate: 0,
      width: 100,
      height: 100,
      naturalWidth: 100,
      naturalHeight: 100,
      zCoordinate: 1,
      rotation: 0,
      opacity: 100,
      transform: { flipX: false, flipY: false },
      layers: [qrcode(personalize)],
    } as unknown as ArtworkObjectLayer;

    const [dto] = saved([group]);
    const [child] = (dto.config?.objectLayerLayers ?? []) as Dto[];

    expect(child.type).toBe('QR_CODE');
    expect(personalizeKeysOf(child)).toEqual([]);
    expect(child.personalization).toEqual({
      enabled: true,
      settings: { link: true, uploadImage: false },
    });
    const [reloadedChild] = (reload(dto) as ArtworkObjectLayer).layers;
    expect((reloadedChild as ArtworkQrcodeLayer).qrcode.personalize).toEqual(personalize);
  });

  it('lowers the layers of an artwork response', () => {
    const [dto] = saved([qrcode({ enabled: false, link: false, uploadImage: false })]);
    const artwork = toCoreArtworkResponse({
      layouts: [{ layers: [{ ...dto, config: { ...dto.config, personalizeEnabled: true } }] }],
    } as never);

    expect((artwork.layouts?.[0]?.layers?.[0] as Dto | undefined)?.config).toMatchObject({
      personalizeEnabled: false,
    });
  });

  it('leaves other layer kinds and layouts without layers untouched', () => {
    const image = { type: 'IMAGE_PLACEHOLDER', config: { personalizeEnabled: true } };
    const noLayers: { name: string; layers?: Dto[] } = { name: 'empty' };

    expect(liftLayerPersonalization([image])).toEqual([image]);
    expect(liftLayoutsLayerPersonalization([noLayers])).toEqual([noLayers]);
  });
});
