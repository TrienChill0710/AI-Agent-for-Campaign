/**
 * The way every artwork, page and layer response reaches core, for two reasons:
 *
 * 1. TEMPORARY cast: the backend's layer `type` enum has `WORD_SEARCH`, `WORD_CLOUD`, `CALENDAR`
 *    and `MOON_PHASE`, but `@makeit-pod/core`'s copies of the artwork DTOs do not yet.
 *    The editor's plugins of those kinds already read and write those types at runtime, so
 *    the generated DTOs are passed to core through these casts.
 *    `coreApiTypesCompat` checks those are the only difference; once core adds them, that
 *    check fails: drop the casts.
 * 2. KEEP: the personalize blocks the save puts on each layer's `personalization` field are
 *    written back into `config`, where core reads them (`layerPersonalizationDtoMapping`).
 *    Removing the casts must keep these functions, or saved toggles stop loading.
 */
import type * as CoreDto from '@makeit-pod/core/artwork/serialization/dto';
import type * as Generated from '@/lib/api/types.gen';
import {
  lowerLayerPersonalization,
  lowerLayoutsLayerPersonalization,
} from '@/lib/artwork/layerPersonalizationDtoMapping';

/** `T` with the layer type literals core's DTO copies lack removed at any depth. */
export type WithoutWordSearch<T> = T extends
  | 'WORD_SEARCH'
  | 'WORD_CLOUD'
  | 'CALENDAR'
  | 'MOON_PHASE'
  ? never
  : T extends readonly (infer U)[]
    ? WithoutWordSearch<U>[]
    : T extends object
      ? { [K in keyof T]: WithoutWordSearch<T[K]> }
      : T;

export const toCoreArtworkResponse = (dto: Generated.ArtworkResponseDto) =>
  (dto.layouts
    ? { ...dto, layouts: lowerLayoutsLayerPersonalization(dto.layouts) }
    : dto) as CoreDto.ArtworkResponseDto;

export const toCorePageResponse = (dto: Generated.PageResponseDto) =>
  ({ ...dto, layouts: lowerLayoutsLayerPersonalization(dto.layouts) }) as CoreDto.PageResponseDto;

export const toCoreLayerResponse = (dto: Generated.LayerResponseDto) =>
  lowerLayerPersonalization([dto])[0] as CoreDto.LayerResponseDto;
