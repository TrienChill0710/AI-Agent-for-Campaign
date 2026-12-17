import { CAMPAIGN_ARTWORK_MIN_SIZE } from '@makeit-pod/core/placement/model/defaults';
import type {
  CampaignArtworkBounds,
  CampaignArtworkPlacementRatio,
  CampaignArtworkTransform,
} from '@makeit-pod/core/placement/model/placement';
import { resolveSlotTransform } from '@makeit-pod/core/placement/resolve';
import type { MockupImageLayout } from '@makeit-pod/core/mockup/transform/mockupImageLayout';
import type { ArtworkPageTexture } from '@/hooks/artwork/useArtworkTextureUrl';
import type { ImageSize } from '@/lib/artwork/imageCache';
import { type CampaignSlotArea, slotBoundsOf } from './campaignSlotAreas';

type PageSize = Pick<
  ArtworkPageTexture,
  'pageWidth' | 'pageHeight' | 'textureWidth' | 'textureHeight'
>;

const isPositive = (width: number, height: number) => width > 0 && height > 0;

const centered = (
  bounds: CampaignArtworkBounds,
  width: number,
  height: number,
): CampaignArtworkTransform => ({
  x: (bounds.width - width) / 2,
  y: (bounds.height - height) / 2,
  width,
  height,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
});

function fitContainTransform(
  bounds: CampaignArtworkBounds,
  size: ImageSize,
): CampaignArtworkTransform {
  const scale = Math.min(bounds.width / size.width, bounds.height / size.height);
  return centered(
    bounds,
    Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, size.width * scale),
    Math.max(CAMPAIGN_ARTWORK_MIN_SIZE, size.height * scale),
  );
}

function originalSizeTransform(
  bounds: CampaignArtworkBounds,
  pageSize: ImageSize,
  imageScale: number,
): CampaignArtworkTransform | null {
  const width = pageSize.width * imageScale;
  const height = pageSize.height * imageScale;
  if (!isPositive(width, height) || width > bounds.width || height > bounds.height) return null;
  return centered(bounds, width, height);
}

export function mockupImageScale(layout: MockupImageLayout, imageSize: ImageSize): number {
  const sourceWidth = layout.image.crop?.width ?? imageSize.width;
  return sourceWidth > 0 ? layout.image.width / sourceWidth : 0;
}

export function resolveInitialSlotTransform(
  slot: CampaignSlotArea,
  page: PageSize,
  sharedRatio?: CampaignArtworkPlacementRatio | null,
): CampaignArtworkTransform {
  const bounds = slotBoundsOf(slot);
  if (sharedRatio) return resolveSlotTransform({ bounds, sharedRatio });
  const textureSize = { width: page.textureWidth, height: page.textureHeight };
  const aspectSize = isPositive(textureSize.width, textureSize.height)
    ? textureSize
    : { width: page.pageWidth, height: page.pageHeight };
  const hasAspect = isPositive(aspectSize.width, aspectSize.height);

  const contained = () =>
    hasAspect ? fitContainTransform(bounds, aspectSize) : resolveSlotTransform({ bounds });

  if (slot.printArea) return contained();

  const original =
    slot.imageScale && isPositive(page.pageWidth, page.pageHeight)
      ? originalSizeTransform(
          bounds,
          { width: page.pageWidth, height: page.pageHeight },
          slot.imageScale,
        )
      : null;
  return original ?? contained();
}
