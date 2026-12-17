import type { QueryClient } from '@tanstack/react-query';
import { CAMPAIGN_THUMBNAIL_SIZE } from '@/constants/campaign.constants';
import { isSlotOfMockup, parsePlacementSlotKey } from '@makeit-pod/core/placement/model/binding';
import {
  type ArtworkPageTexture,
  fetchArtworkPageSummaries,
  fetchArtworkPageTextures,
  fetchArtworkTextureUrl,
} from '@/hooks/artwork/useArtworkTextureUrl';
import { fetchCampaignMockupDetail } from '@/hooks/campaign/useCampaignMockupDetails';
import type {
  CampaignMockupSelectionDto,
  ScenarioApplyDto,
  UpdateCampaignDto,
} from '@/lib/api/types.gen';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { type ImageSize, loadImageSize } from '@/lib/artwork/imageCache';
import { dataUrlToFile } from '@/lib/artwork/thumbnailUpload';
import { uploadFile } from '@/lib/services/upload.service';
import type {
  CampaignArtworkSelection,
  CampaignMockupDetail,
  CampaignProduct,
  CampaignVariantMapping,
} from '@/types/campaign.types';
import { buildCampaignStep3Request } from './campaignOptionSets';
import { toCampaignPlacementDto } from './campaignPlacementDto';
import { resolveMockupSlotAreas, toMockupId } from './campaignSlotAreas';
import {
  type CampaignSlotArtwork,
  otherArtworkPageIds,
  slotArtworkByPage,
  toCampaignArtworkPages,
} from './campaignSlotPages';
import { resolveInitialSlotTransform } from './campaignSlotPlacement';
import { renderCampaignPreviewDataUrl } from './renderCampaignPreview';

export interface BuildCampaignMockupsInput {
  selection: CampaignArtworkSelection;
  pageTextures?: Readonly<Record<number, ArtworkPageTexture | null>>;
  getDetail: (mockupId: number) => Promise<CampaignMockupDetail>;
  getImageSize: (url: string) => Promise<ImageSize | null>;
  knownPageIds?: ReadonlySet<number>;
}

export async function buildCampaignMockupSelections({
  selection,
  pageTextures,
  getDetail,
  getImageSize,
  knownPageIds,
}: BuildCampaignMockupsInput): Promise<CampaignMockupSelectionDto[]> {
  const { transforms, pageIds, sharedRatio, lockAspectRatio } = selection;
  const mockups = selection.mockups.flatMap((mockup) => {
    const mockupId = toMockupId(mockup.id);
    return mockupId == null ? [] : [{ item: mockup, mockupId }];
  });

  return Promise.all(
    mockups.map(async ({ item, mockupId }) => {
      const detail = await getDetail(mockupId);
      const slots = await resolveMockupSlotAreas(item, detail, getImageSize);

      const placements = slots.flatMap((slot) => {
        const binding = parsePlacementSlotKey(slot.key);
        const pageId = pageIds[slot.key];
        if (!binding || pageId == null) return [];
        if (knownPageIds && knownPageIds.size > 0 && !knownPageIds.has(pageId)) return [];
        let transform = transforms[slot.key];
        if (!transform) {
          const texture = pageTextures?.[pageId];
          if (!texture) return [];
          transform = resolveInitialSlotTransform(slot, texture, sharedRatio);
        }
        return [toCampaignPlacementDto(binding, pageId, transform, lockAspectRatio)];
      });

      return { mockupId, placements };
    }),
  );
}

/** Whether the save is still wanted: false once the user left the campaign. */
export type IsSaveCurrent = () => boolean;

const ALWAYS_CURRENT: IsSaveCurrent = () => true;

async function uploadCampaignThumbnail(
  queryClient: QueryClient,
  selection: CampaignArtworkSelection,
  artworkUrl: string,
  slotArtworkUrls: CampaignSlotArtwork<string>,
  isCurrent: IsSaveCurrent,
): Promise<number | null> {
  const mockup = selection.mockups[0];
  const mockupId = mockup ? toMockupId(mockup.id) : null;
  if (!mockup?.thumbnail || mockupId == null || !isCurrent()) return null;

  const dataUrl = await renderCampaignPreviewDataUrl(
    CAMPAIGN_THUMBNAIL_SIZE,
    {
      mockupId: mockup.id,
      mockupUrl: mockup.thumbnail,
      artworkUrl,
      slotArtworkUrls,
      detail: await fetchCampaignMockupDetail(queryClient, mockupId),
      transforms: selection.transforms,
    },
    'image/webp',
    0.8,
  );
  // An upload for a campaign the user left would be an unused file.
  if (!dataUrl || !isCurrent()) return null;

  const file = await dataUrlToFile(dataUrl, 'campaign-thumbnail');
  const { mediaId } = await uploadFile('image', file, { variant: 'thumbnail' });
  return mediaId;
}

export async function buildCampaignArtworkRequest(
  queryClient: QueryClient,
  selection: CampaignArtworkSelection,
  isCurrent: IsSaveCurrent = ALWAYS_CURRENT,
): Promise<UpdateCampaignDto> {
  const artworkId = selection.artwork ? Number(selection.artwork.id) : Number.NaN;
  if (!Number.isInteger(artworkId) || artworkId <= 0) {
    throw new Error('Campaign artwork is missing');
  }

  const artworkUrl = await fetchArtworkTextureUrl(
    queryClient,
    artworkId,
    selection.artwork?.thumbnail,
  );
  const hasSlotPages = Object.keys(selection.pageIds).length > 0;
  const artworkPages =
    selection.artworkPages.length > 0 || !hasSlotPages
      ? selection.artworkPages
      : toCampaignArtworkPages(await fetchArtworkPageSummaries(queryClient, artworkId));
  const thumbnailMockupId = selection.mockups[0]?.id;
  const knownPageIds = new Set(artworkPages.map((page) => page.id));
  const usedPageIds = [
    ...new Set(
      Object.entries(selection.pageIds).flatMap(([slotKey, pageId]) =>
        (knownPageIds.size === 0 || knownPageIds.has(pageId)) &&
        (!selection.transforms[slotKey] ||
          (thumbnailMockupId != null && isSlotOfMockup(slotKey, thumbnailMockupId)))
          ? [pageId]
          : [],
      ),
    ),
  ];
  const pageTextures =
    usedPageIds.length > 0
      ? await fetchArtworkPageTextures(queryClient, artworkId, usedPageIds)
      : {};
  const pageArtworkUrls: Record<number, string | null> = {};
  for (const pageId of otherArtworkPageIds(selection.pageIds, artworkPages)) {
    pageArtworkUrls[pageId] = pageTextures[pageId]?.url ?? null;
  }
  const slotArtworkUrls = slotArtworkByPage(
    selection.pageIds,
    artworkPages,
    artworkUrl,
    pageArtworkUrls,
  );

  const [mockups, thumbnailMediaId] = await Promise.all([
    buildCampaignMockupSelections({
      selection,
      pageTextures,
      getDetail: (mockupId) => fetchCampaignMockupDetail(queryClient, mockupId),
      getImageSize: loadImageSize,
      knownPageIds,
    }),
    artworkUrl
      ? uploadCampaignThumbnail(
          queryClient,
          selection,
          artworkUrl,
          slotArtworkUrls,
          isCurrent,
        ).catch((error: unknown) => {
          console.error('Failed to upload campaign thumbnail:', error);
          return null;
        })
      : null,
  ]);

  return {
    artworkId,
    mockups,
    ...(thumbnailMediaId != null ? { thumbnailMediaId } : {}),
  };
}

export function buildCampaignStep2Request(
  products: CampaignProduct[],
  mappings: CampaignVariantMapping[],
): UpdateCampaignDto {
  return {
    products: products.map((product) => ({ productGid: product.id })),
    mappings: mappings.flatMap((mapping) => {
      const mockupId = Number(mapping.mockupId);
      return Number.isInteger(mockupId) && mockupId > 0
        ? [{ productGid: mapping.productGid, variantGid: mapping.variantGid, mockupId }]
        : [];
    }),
  };
}

/** A campaign step whose data is sent on save: Step 1, Step 2 or Step 3. */
export type CampaignSaveStep = 'artwork' | 'products' | 'options';
/** What the user changed since the last save: a step, or the name (always sent). */
export type CampaignDirtyStep = CampaignSaveStep | 'name';

export interface CampaignSaveInput {
  name: string;
  selection: CampaignArtworkSelection | null;
  products: CampaignProduct[];
  mappings: CampaignVariantMapping[];
  options: CampaignOption[];
  scenarioApply?: ScenarioApplyDto;
}

/**
 * The update body for `steps`, the steps that changed. The API keeps an omitted step and
 * clears a step sent as `[]`, so a step that did not change is left out: sending it from
 * local state that is stale or not loaded would overwrite or delete it. The thumbnail is
 * made again whenever the artwork step is sent, unless `isCurrent` turns false first.
 */
export async function buildCampaignSaveRequest(
  queryClient: QueryClient,
  { name, selection, products, mappings, options, scenarioApply }: CampaignSaveInput,
  steps: ReadonlySet<CampaignDirtyStep>,
  isCurrent: IsSaveCurrent = ALWAYS_CURRENT,
): Promise<UpdateCampaignDto> {
  return {
    name,
    ...(steps.has('artwork') && selection?.artwork
      ? await buildCampaignArtworkRequest(queryClient, selection, isCurrent)
      : {}),
    ...(steps.has('products') ? buildCampaignStep2Request(products, mappings) : {}),
    ...(steps.has('options') ? buildCampaignStep3Request(options, scenarioApply) : {}),
  };
}
