'use client';

import { useEffect, useMemo } from 'react';
import { parsePlacementSlotKey } from '@makeit-pod/core/placement/model/binding';
import type {
  CampaignArtworkPlacementRatio,
  CampaignArtworkTransform,
  CampaignArtworkTransforms,
} from '@makeit-pod/core/placement/model/placement';
import { useArtworkPageTextures } from '@/hooks/artwork/useArtworkPageTextures';
import type { CampaignSlotArea } from '@/lib/campaign/campaignSlotAreas';
import { resolveInitialSlotTransform } from '@/lib/campaign/campaignSlotPlacement';
import type { CampaignSlotPages } from '@/types/campaign.types';
import type { CampaignFirstPage } from './useCampaignSlotArtwork';

export function useInitializeSlotTransforms(
  artworkId: string | number | null | undefined,
  slotsByMockup: Record<string, CampaignSlotArea[]>,
  pageIds: CampaignSlotPages,
  transforms: CampaignArtworkTransforms,
  initializeTransform: (slotKey: string, transform: CampaignArtworkTransform) => void,
  firstPage: CampaignFirstPage,
  sharedRatio: CampaignArtworkPlacementRatio | null,
) {
  const unplacedPageIds = useMemo(() => {
    const ids = new Set<number>();
    for (const [slotKey, pageId] of Object.entries(pageIds)) {
      if (!transforms[slotKey] && pageId !== firstPage.pageId) ids.add(pageId);
    }
    return [...ids];
  }, [firstPage.pageId, pageIds, transforms]);
  const { textures } = useArtworkPageTextures(artworkId, unplacedPageIds);

  useEffect(() => {
    for (const [slotKey, pageId] of Object.entries(pageIds)) {
      if (transforms[slotKey]) continue;
      const mockupId = parsePlacementSlotKey(slotKey)?.mockupId;
      const slot =
        mockupId === undefined
          ? undefined
          : slotsByMockup[mockupId]?.find((candidate) => candidate.key === slotKey);
      const texture = pageId === firstPage.pageId ? firstPage.texture : textures[pageId];
      if (slot && texture)
        initializeTransform(slotKey, resolveInitialSlotTransform(slot, texture, sharedRatio));
    }
  }, [firstPage, initializeTransform, pageIds, sharedRatio, slotsByMockup, textures, transforms]);
}
