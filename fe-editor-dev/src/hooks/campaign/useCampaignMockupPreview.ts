'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { parsePlacementSlotKey } from '@makeit-pod/core/placement/model/binding';
import useImage from 'use-image';
import type { CampaignArtworkTransforms } from '@makeit-pod/core/placement/model/placement';
import { imageSizeOf } from '@/lib/artwork/imageCache';
import { computeCampaignMockupLayout, listMockupSlotAreas } from '@/lib/campaign/campaignSlotAreas';
import { type CampaignSlotArtwork, slotArtworkOf } from '@/lib/campaign/campaignSlotPages';
import { drawCampaignPreview } from '@/lib/campaign/renderCampaignPreview';
import type { SelectionItem } from '@/types/campaign.types';
import { useCampaignMockupDetails } from './useCampaignMockupDetails';
import { useCampaignSlotArtworkImages } from './useCampaignSlotArtwork';

const sameRecord = (a: CampaignSlotArtwork<string>, b: CampaignSlotArtwork<string>) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

function useMockupSlotArtwork(
  mockupId: string | undefined,
  transforms: CampaignArtworkTransforms | undefined,
  artworkUrl: string | undefined,
  slotArtworkUrls: CampaignSlotArtwork<string> | undefined,
) {
  const scoped = useMemo(() => {
    if (!slotArtworkUrls || mockupId === undefined) return null;
    const own: Record<string, string | null | undefined> = {};
    let needsFallback = false;
    for (const slotKey of Object.keys(transforms ?? {})) {
      if (parsePlacementSlotKey(slotKey)?.mockupId !== mockupId) continue;
      if (slotKey in slotArtworkUrls) own[slotKey] = slotArtworkUrls[slotKey];
      else needsFallback = true;
    }
    return { own, needsFallback };
  }, [mockupId, slotArtworkUrls, transforms]);
  const stableRef = useRef<CampaignSlotArtwork<string> | undefined>(undefined);
  if (scoped && !(stableRef.current && sameRecord(stableRef.current, scoped.own))) {
    stableRef.current = scoped.own;
  }
  if (!scoped) return { artworkUrl, slotArtworkUrls };
  return {
    artworkUrl: scoped.needsFallback ? artworkUrl : undefined,
    slotArtworkUrls: stableRef.current,
  };
}

export function useCampaignMockupPreview(
  mockup: SelectionItem | null,
  artworkUrl: string | undefined,
  transforms: CampaignArtworkTransforms | undefined,
  size: number,
  allSlotArtworkUrls?: CampaignSlotArtwork<string>,
) {
  const scopedArtwork = useMockupSlotArtwork(
    mockup?.id,
    transforms,
    artworkUrl,
    allSlotArtworkUrls,
  );
  const slotArtworkUrls = scopedArtwork.slotArtworkUrls;
  const [preview, setPreview] = useState<string | null>(null);

  const detailMockups = useMemo(() => (mockup ? [mockup] : []), [mockup]);
  const { detailsByMockupId, pendingByMockupId } = useCampaignMockupDetails(detailMockups);
  const detail = mockup ? detailsByMockupId[mockup.id] : undefined;
  const isDetailPending = !!mockup && !detail && !!pendingByMockupId[mockup.id];

  const [mockupImage] = useImage(mockup?.thumbnail ?? '', 'anonymous');
  const fallbackUrl = scopedArtwork.artworkUrl;
  const { artworkImage, slotArtworkImages } = useCampaignSlotArtworkImages(
    fallbackUrl,
    slotArtworkUrls,
  );

  useEffect(() => {
    const hasArtwork = !!fallbackUrl || Object.values(slotArtworkUrls ?? {}).some((url) => !!url);
    if (!mockup || !hasArtwork || !transforms) {
      setPreview(null);
      return;
    }
    if (!mockupImage || (fallbackUrl && !artworkImage) || isDetailPending) return;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return;

    const imageSize = imageSizeOf(mockupImage);
    const layout = computeCampaignMockupLayout(detail, imageSize);
    const slots = listMockupSlotAreas(mockup.id, detail, layout, imageSize);
    const isArtworkPending = slots.some(
      (slot) =>
        transforms[slot.key] &&
        slotArtworkOf(slotArtworkImages, slot.key, artworkImage) === undefined,
    );
    if (isArtworkPending) return;
    drawCampaignPreview(context, size, {
      mockupImage,
      artworkImage,
      slotArtworkImages,
      imageTransform: detail?.imageTransform ?? null,
      layout,
      slots,
      transforms,
    });

    try {
      setPreview(canvas.toDataURL('image/png'));
    } catch (error) {
      console.error('Failed to render campaign mockup preview:', error);
      setPreview(null);
    }
  }, [
    artworkImage,
    fallbackUrl,
    detail,
    isDetailPending,
    mockup,
    mockupImage,
    size,
    slotArtworkImages,
    slotArtworkUrls,
    transforms,
  ]);

  return preview;
}
