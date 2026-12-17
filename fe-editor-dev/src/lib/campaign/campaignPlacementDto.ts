import { normalizeArtworkRotation } from '@makeit-pod/core/placement/artworkPlacement';
import { type PlacementBinding, placementSlotKey } from '@makeit-pod/core/placement/model/binding';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import type { CampaignPlacementDto, CampaignPlacementResponseDto } from '@/lib/api/types.gen';

export const CAMPAIGN_CANVAS_AREA_KEY = 'canvas';

const toApiInteger = (value: number) => Math.round(value);

export function toCampaignPlacementDto(
  binding: PlacementBinding,
  pageId: number,
  transform: CampaignArtworkTransform,
  lockAspectRatio: boolean,
): CampaignPlacementDto {
  const printAreaId = binding.printAreaId == null ? null : Number(binding.printAreaId);
  // TODO: the regenerated spec requires `pageId`; it is not sent yet, so the request is
  // unchanged — the cast only keeps the build green until the page is wired through.
  return {
    pageId,
    ...(printAreaId == null || !Number.isFinite(printAreaId)
      ? { printAreaId: null, areaKey: CAMPAIGN_CANVAS_AREA_KEY }
      : { printAreaId }),
    x: toApiInteger(transform.x),
    y: toApiInteger(transform.y),
    width: toApiInteger(transform.width),
    height: toApiInteger(transform.height),
    rotation: normalizeArtworkRotation(transform.rotation),
    lockAspectRatio,
    flipHorizontal: transform.scaleX < 0,
    flipVertical: transform.scaleY < 0,
  } as CampaignPlacementDto;
}

export function fromCampaignPlacementDto(
  mockupId: string,
  placement: CampaignPlacementResponseDto,
): { slotKey: string; pageId: number; transform: CampaignArtworkTransform } {
  return {
    pageId: placement.pageId,
    slotKey: placementSlotKey({
      mockupId,
      printAreaId: placement.printAreaId == null ? null : String(placement.printAreaId),
    }),
    transform: {
      x: placement.x,
      y: placement.y,
      width: placement.width,
      height: placement.height,
      rotation: placement.rotation ?? 0,
      scaleX: placement.flipHorizontal ? -1 : 1,
      scaleY: placement.flipVertical ? -1 : 1,
    },
  };
}
