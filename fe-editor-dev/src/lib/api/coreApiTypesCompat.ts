/**
 * Compile-time check that `@makeit-pod/core`'s copies of the API DTOs still match the
 * generated client. `tsc` fails here when `pnpm generate-api` changes a DTO core reads or
 * writes; run `pnpm sync:api-types` in the core repo, release it and update the dependency.
 */
import type * as ArtworkDto from '@makeit-pod/core/artwork/serialization/dto';
import type * as MockupDto from '@makeit-pod/core/mockup/serialization/dto';
import type * as Generated from '@/lib/api/types.gen';
// TEMPORARY: core lacks `WORD_SEARCH`/`WORD_CLOUD`; compare without it (see lib/artwork/core-dto-word-search-shim).
import type { WithoutWordSearch as W } from '@/lib/artwork/core-dto-word-search-shim';

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

export type CoreApiTypesMatch = [
  // TEMPORARY: core also lacks the new `dpi`; the editor reads it via lib/artwork/artworkDpi.
  Same<ArtworkDto.ArtworkResponseDto, Omit<W<Generated.ArtworkResponseDto>, 'dpi'>>,
  Same<ArtworkDto.ArtworkLayoutResponseDto, W<Generated.ArtworkLayoutResponseDto>>,
  Same<ArtworkDto.CreateArtworkDto, W<Generated.CreateArtworkDto>>,
  Same<ArtworkDto.LayerResponseDto, W<Generated.LayerResponseDto>>,
  Same<ArtworkDto.LayoutLayerDto, W<Generated.LayoutLayerDto>>,
  Same<ArtworkDto.PageResponseDto, W<Generated.PageResponseDto>>,
  Same<ArtworkDto.UpdateArtworkDto, W<Generated.UpdateArtworkDto>>,
  Same<ArtworkDto.UpdateArtworkLayoutDto, W<Generated.UpdateArtworkLayoutDto>>,
  Same<ArtworkDto.UpdateLayoutLayerDto, W<Generated.UpdateLayoutLayerDto>>,
  Same<MockupDto.BackgroundResponseDto, Generated.BackgroundResponseDto>,
  Same<MockupDto.MockupProductImageResponseDto, Generated.MockupProductImageResponseDto>,
  Same<MockupDto.PrintAreaResponseDto, Generated.PrintAreaResponseDto>,
  Same<MockupDto.MockupBackgroundDto, Generated.MockupBackgroundDto>,
  Same<MockupDto.MockupPrintAreaDto, Generated.MockupPrintAreaDto>,
  Same<MockupDto.MockupProductImageItemDto, Generated.MockupProductImageItemDto>,
];

const allMatch: CoreApiTypesMatch = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];

export default allMatch;
