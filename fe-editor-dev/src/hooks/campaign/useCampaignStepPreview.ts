'use client';

import { useMemo } from 'react';
import { useArtworkTextureUrl } from '@/hooks/artwork/useArtworkTextureUrl';
import { CAMPAIGN_STEP_PREVIEW_SIZE } from '@/constants/campaign.constants';
import type { CampaignArtworkSelection } from '@/types/campaign.types';
import { NO_ARTWORK_PAGES, NO_SLOT_PAGES } from '@/lib/campaign/campaignSlotPages';
import { useCampaignMockupPreview } from './useCampaignMockupPreview';
import { useCampaignSlotArtworkUrls } from './useCampaignSlotArtwork';

export const STEP_CARD_THUMBNAILS = 2;

export function useCampaignStepPreview(selection: CampaignArtworkSelection | null) {
  const artwork = selection?.artwork ?? null;
  const artworkUrl = useArtworkTextureUrl(artwork?.id, artwork?.thumbnail);
  const slotArtworkUrls = useCampaignSlotArtworkUrls(
    artwork?.id,
    selection?.artworkPages ?? NO_ARTWORK_PAGES,
    selection?.pageIds ?? NO_SLOT_PAGES,
    artworkUrl,
  );
  const mockups = artwork ? (selection?.mockups ?? []) : [];
  const first = useCampaignMockupPreview(
    mockups[0] ?? null,
    artworkUrl,
    selection?.transforms,
    CAMPAIGN_STEP_PREVIEW_SIZE,
    slotArtworkUrls,
  );
  const second = useCampaignMockupPreview(
    mockups[1] ?? null,
    artworkUrl,
    selection?.transforms,
    CAMPAIGN_STEP_PREVIEW_SIZE,
    slotArtworkUrls,
  );
  return useMemo(
    () => ({ artworkUrl, previews: [first, second].filter((item): item is string => !!item) }),
    [artworkUrl, first, second],
  );
}
