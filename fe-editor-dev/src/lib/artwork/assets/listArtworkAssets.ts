import { ArtworkAssets } from '@/lib/api/sdk.gen';
import type {
  ArtworkAssetResponseDto,
  ArtworkAssetsControllerListResponse,
} from '@/lib/api/types.gen';

const ASSET_LIST_PAGE_SIZE = 100;

export async function listArtworkAssets(
  artworkId: number,
  type: ArtworkAssetResponseDto['type'],
): Promise<ArtworkAssetResponseDto[]> {
  const assets: ArtworkAssetResponseDto[] = [];
  let page: number | undefined = 1;
  while (page) {
    const response: { data: ArtworkAssetsControllerListResponse } =
      await ArtworkAssets.artworkAssetsControllerList({
        path: { artworkId },
        query: { type, page, limit: ASSET_LIST_PAGE_SIZE },
        throwOnError: true,
      });
    assets.push(...response.data.data.data);
    page = response.data.data.pagination.nextPage;
  }
  return assets;
}
