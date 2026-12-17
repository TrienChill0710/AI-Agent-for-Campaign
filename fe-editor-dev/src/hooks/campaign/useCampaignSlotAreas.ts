'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CampaignArtworkBounds } from '@makeit-pod/core/placement/model/placement';
import { type ImageSize, loadImageSize } from '@/lib/artwork/imageCache';
import {
  type CampaignSlotArea,
  computeCampaignMockupLayout,
  listMockupSlotAreas,
  slotBoundsOf,
} from '@/lib/campaign/campaignSlotAreas';
import type { CampaignMockupDetail, SelectionItem } from '@/types/campaign.types';

const hasPrintAreas = (detail: CampaignMockupDetail | undefined) =>
  (detail?.printAreas.length ?? 0) > 0;

const needsImageSize = (mockup: SelectionItem, detail: CampaignMockupDetail | undefined) =>
  !!detail && !hasPrintAreas(detail) && !!mockup.thumbnail;

export function useCampaignSlotAreas(
  mockups: SelectionItem[],
  detailsByMockupId: Record<string, CampaignMockupDetail>,
) {
  const [imageSizes, setImageSizes] = useState<Record<string, ImageSize | null>>({});
  const requestedRef = useRef(new Set<string>());

  useEffect(() => {
    for (const mockup of mockups) {
      const url = mockup.thumbnail;
      if (!url || !needsImageSize(mockup, detailsByMockupId[mockup.id])) continue;
      if (requestedRef.current.has(url)) continue;
      requestedRef.current.add(url);
      void loadImageSize(url).then((size) => setImageSizes((prev) => ({ ...prev, [url]: size })));
    }
  }, [detailsByMockupId, mockups]);

  return useMemo(() => {
    const slotsByMockup: Record<string, CampaignSlotArea[]> = {};
    const boundsBySlot: Record<string, CampaignArtworkBounds> = {};
    for (const mockup of mockups) {
      const detail = detailsByMockupId[mockup.id];
      if (!detail) continue;
      const url = mockup.thumbnail;
      const isImageSizeNeeded = needsImageSize(mockup, detail);
      if (isImageSizeNeeded && url && imageSizes[url] === undefined) continue;
      const imageSize = isImageSizeNeeded && url ? imageSizes[url] : null;
      const layout = computeCampaignMockupLayout(detail, imageSize);
      const slots = listMockupSlotAreas(mockup.id, detail, layout, imageSize);
      slotsByMockup[mockup.id] = slots;
      for (const slot of slots) boundsBySlot[slot.key] = slotBoundsOf(slot);
    }
    return { slotsByMockup, boundsBySlot };
  }, [detailsByMockupId, imageSizes, mockups]);
}
