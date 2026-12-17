import type {
  AssetItemSearchSummaryDto,
  ClipartResponseDto,
  LibraryResponseDto,
  MediaResponseDto,
} from '@/lib/api/types.gen';

export type LibraryAssetType = LibraryResponseDto['assetType'];

export type LibraryAssetItem = Pick<ClipartResponseDto, 'id' | 'name' | 'media'>;

export const mediaUrls = (items?: MediaResponseDto[] | null): string[] =>
  (items ?? []).map((media) => media.fileUrl);

export const clipartImageUrl = (clipart: Pick<ClipartResponseDto, 'media'>) =>
  clipart.media.fileUrl;

export const clipartThumbnailUrl = (
  clipart: Pick<ClipartResponseDto, 'media' | 'thumbnailMedia'>,
) => clipart.thumbnailMedia?.fileUrl ?? clipart.media.fileUrl;

export const isSingleColorVector = (item: {
  colorType?: string;
  metadata?: Record<string, unknown> | null;
}): boolean => (item.colorType ?? item.metadata?.colorType) === 'single_color';

export const searchItemImageUrl = (
  item: Pick<AssetItemSearchSummaryDto, 'media' | 'thumbnailMedia'>,
) => item.media?.fileUrl ?? item.thumbnailMedia?.fileUrl ?? '';
