import type { QueryClient } from '@tanstack/react-query';
import { isSlotOfMockup } from '@makeit-pod/core/placement/model/binding';
import type {
  CampaignArtworkPlacementRatio,
  CampaignArtworkTransforms,
} from '@makeit-pod/core/placement/model/placement';
import { fetchArtworkPageTextures } from '@/hooks/artwork/useArtworkTextureUrl';
import { fetchCampaignMockupDetail } from '@/hooks/campaign/useCampaignMockupDetails';
import { loadImageSize } from '@/lib/artwork/imageCache';
import type { CampaignArtworkPage, CampaignSlotPages, SelectionItem } from '@/types/campaign.types';
import { type CampaignSlotArea, resolveMockupSlotAreas, toMockupId } from './campaignSlotAreas';
import { resolveInitialSlotTransform } from './campaignSlotPlacement';

interface ResolvePlacementsInput {
  queryClient: QueryClient;
  artworkId: number;
  artworkPages: readonly CampaignArtworkPage[];
  mockups: readonly SelectionItem[];
  pageIds: CampaignSlotPages;
  transforms: CampaignArtworkTransforms;
  sharedRatio: CampaignArtworkPlacementRatio | null;
}

export async function resolvePlacements({
  queryClient,
  artworkId,
  artworkPages,
  mockups,
  pageIds,
  transforms,
  sharedRatio,
}: ResolvePlacementsInput) {
  const knownPageIds = new Set(artworkPages.map((page) => page.id));
  const nextPageIds: CampaignSlotPages = {};
  for (const [slotKey, pageId] of Object.entries(pageIds)) {
    if (knownPageIds.size === 0 || knownPageIds.has(pageId)) nextPageIds[slotKey] = pageId;
  }

  const slotsByMockup = await Promise.all(
    mockups.map(async (item) => {
      const mockupId = toMockupId(item.id);
      if (mockupId == null) return null;
      try {
        const detail = await fetchCampaignMockupDetail(queryClient, mockupId);
        return { item, slots: await resolveMockupSlotAreas(item, detail, loadImageSize) };
      } catch {
        return null;
      }
    }),
  );

  const slotByKey = new Map<string, CampaignSlotArea>();
  for (const entry of slotsByMockup) {
    if (!entry) continue;
    const keys = new Set(entry.slots.map((slot) => slot.key));
    for (const slot of entry.slots) slotByKey.set(slot.key, slot);
    for (const slotKey of Object.keys(nextPageIds)) {
      if (isSlotOfMockup(slotKey, entry.item.id) && !keys.has(slotKey)) delete nextPageIds[slotKey];
    }
  }

  const nextTransforms: CampaignArtworkTransforms = {};
  for (const [slotKey, transform] of Object.entries(transforms)) {
    if (slotKey in nextPageIds) nextTransforms[slotKey] = transform;
  }

  const missing = Object.entries(nextPageIds).filter(
    ([slotKey]) => !nextTransforms[slotKey] && slotByKey.has(slotKey),
  );
  if (missing.length > 0) {
    const textures = await fetchArtworkPageTextures(queryClient, artworkId, [
      ...new Set(missing.map(([, pageId]) => pageId)),
    ]);
    for (const [slotKey, pageId] of missing) {
      const texture = textures[pageId];
      const slot = slotByKey.get(slotKey);
      if (texture && slot)
        nextTransforms[slotKey] = resolveInitialSlotTransform(slot, texture, sharedRatio);
    }
  }

  return { pageIds: nextPageIds, transforms: nextTransforms };
}
