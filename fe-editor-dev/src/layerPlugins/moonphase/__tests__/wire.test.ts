import { describe, expect, it } from 'vitest';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import {
  layerResponseToEditorLayer,
  objectLayersToCreateDto,
} from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import type { LayerResponseDto } from '@/lib/api/types.gen';
import { toCoreLayerResponse } from '@/lib/artwork/core-dto-word-search-shim';
import { liftLayerPersonalization } from '@/lib/artwork/layerPersonalizationDtoMapping';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { addMoonphaseCustomStyle, toggleMoonphaseStyle } from '../data/commands';
import { createDefaultMoonphaseLayer } from '../data/defaults';
import { MoonStyleId } from '../data/styles';

type Dto = { type?: string; config?: Record<string, unknown>; personalization?: unknown };

const MEDIA = 'https://cdn.test/media/uploads/moon';

const layer = () => {
  const base = createDefaultMoonphaseLayer({ id: 'moonphase-1', x: 0, y: 0, zCoordinate: 1 });
  const withCustom = addMoonphaseCustomStyle(base, {
    id: 'custom-a',
    name: 'Our moon',
    images: Array.from({ length: 8 }, (_, i) => ({
      src: `${MEDIA}/${i + 1}.png`,
      width: 512,
      height: 512,
    })),
  });
  return toggleMoonphaseStyle(toggleMoonphaseStyle(withCustom, MoonStyleId.BLOOD), 'custom-a');
};

const saved = (source: ArtworkPersistedLayer) =>
  liftLayerPersonalization(objectLayersToCreateDto(artworkLayerSet, [source]) as Dto[])[0];

describe('moonphase on the wire', () => {
  it('saves a MOON_PHASE layer with media paths and its personalization settings', () => {
    const dto = saved(layer() as unknown as ArtworkPersistedLayer);
    expect(dto.type).toBe('MOON_PHASE');
    expect(dto.config).toMatchObject({ date: '2026-01-01', style: MoonStyleId.LIGHT });
    const [custom] = dto.config?.customStyles as { images: { src: string }[] }[];
    expect(custom.images[0]).toEqual({ src: 'media/uploads/moon/1.png', width: 512, height: 512 });
    expect(dto.personalization).toEqual({
      enabled: true,
      settings: {
        dateEnabled: true,
        styleEnabled: true,
        styles: [MoonStyleId.LIGHT, MoonStyleId.BLOOD, 'custom-a'],
      },
    });
    expect(Object.keys(dto.config ?? {}).filter((key) => key.startsWith('personalize'))).toEqual(
      [],
    );
  });

  it('reads back the personalization the backend returns', () => {
    const source = layer();
    const dto = saved(source as unknown as ArtworkPersistedLayer);
    const reloaded = layerResponseToEditorLayer(
      artworkLayerSet,
      toCoreLayerResponse({ ...dto, id: 1 } as unknown as LayerResponseDto),
    ) as unknown as ReturnType<typeof layer>;
    expect(reloaded.moonphase.personalize).toEqual(source.moonphase.personalize);
  });
});
