import type { CampaignArtworkTransforms } from '@makeit-pod/core/placement/model/placement';
import type {
  CampaignDetailDto,
  CampaignDetailWithPagesDto,
  CampaignOptionPageResponseDto,
  GeneratedCampaignDetailWithPagesDto,
} from '@/lib/api/types.gen';
import type {
  CampaignArtworkSelection,
  CampaignProduct,
  CampaignSlotPages,
  CampaignVariantMapping,
  SelectionItem,
  VariantMockupLinks,
} from '@/types/campaign.types';
import { fromCampaignPlacementDto } from './campaignPlacementDto';
import { NO_ARTWORK_PAGES } from './campaignSlotPages';
import { savedCampaignProduct } from './shopifyProducts';

export function flatCampaignDetail({
  pages,
  ...detail
}: CampaignDetailWithPagesDto): CampaignDetailDto {
  return { ...detail, optionSets: pages.flatMap((page) => page.optionSets) };
}

function optionPagesOf(
  optionSets: CampaignDetailDto['optionSets'],
): CampaignOptionPageResponseDto[] {
  const pages = new Map<number | null, CampaignOptionPageResponseDto>();
  for (const set of optionSets ?? []) {
    const id = set.pageId ?? null;
    const page = pages.get(id);
    if (page) {
      page.optionSets.push(set);
      page.position = Math.min(page.position, set.position);
    } else {
      pages.set(id, { id, position: set.position, optionSets: [set] });
    }
  }
  return [...pages.values()].sort((a, b) => a.position - b.position);
}

export const campaignDetailResponse = ({
  optionSets,
  ...detail
}: CampaignDetailDto): GeneratedCampaignDetailWithPagesDto => ({
  data: { ...detail, pages: optionPagesOf(optionSets) },
  message: 'OK',
  timestamp: detail.updatedAt,
});

/**
 * Step 1 of a saved campaign. The artwork has no title or image here: the campaign thumbnail
 * is a mockup with the artwork on it, so the artwork image is painted from the artwork itself
 * (`useArtworkTextureUrl`) and its name read from the artwork.
 */
export function hydrateCampaignSelection(
  detail: CampaignDetailDto,
): CampaignArtworkSelection | null {
  if (detail.artworkId == null) return null;

  const transforms: CampaignArtworkTransforms = {};
  const pageIds: CampaignSlotPages = {};
  let lockAspectRatio: boolean | undefined;
  const mockups: SelectionItem[] = detail.mockups.map((mockup) => {
    const mockupId = String(mockup.mockupId);
    for (const placement of mockup.placements) {
      const { slotKey, pageId, transform } = fromCampaignPlacementDto(mockupId, placement);
      transforms[slotKey] = transform;
      pageIds[slotKey] = pageId;
      lockAspectRatio ??= placement.lockAspectRatio;
    }
    return {
      id: mockupId,
      title: mockup.name ?? '',
      thumbnail: mockup.thumbnailUrl ?? undefined,
      source: 'library',
    };
  });

  return {
    artwork: { id: String(detail.artworkId), title: '', thumbnail: undefined },
    artworkPages: NO_ARTWORK_PAGES,
    mockups,
    pageIds,
    transforms,
    sharedRatio: null,
    lockAspectRatio: lockAspectRatio ?? true,
  };
}

export const hydrateCampaignProducts = (detail: CampaignDetailDto): CampaignProduct[] =>
  [...detail.products].sort((a, b) => a.sortOrder - b.sortOrder).map(savedCampaignProduct);

export const hydrateCampaignLinks = (detail: CampaignDetailDto): VariantMockupLinks =>
  Object.fromEntries(
    detail.products.flatMap((product) =>
      product.variantMappings.map((mapping) => [mapping.variantGid, String(mapping.mockupId)]),
    ),
  );

export const hydrateCampaignMappings = (detail: CampaignDetailDto): CampaignVariantMapping[] =>
  detail.products.flatMap((product) =>
    product.variantMappings.map((mapping) => ({
      productGid: product.productGid,
      variantGid: mapping.variantGid,
      mockupId: String(mapping.mockupId),
    })),
  );
