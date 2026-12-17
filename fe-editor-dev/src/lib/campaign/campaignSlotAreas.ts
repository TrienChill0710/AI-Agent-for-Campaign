import { CAMPAIGN_CANVAS_SIZE } from '@/constants/campaign.constants';
import type { MockupImageTransform } from '@makeit-pod/core/mockup/model/mockup';
import {
  computeMockupImageLayout,
  type MockupImageFrame,
  type MockupImageLayout,
  resolveMockupImageRect,
} from '@makeit-pod/core/mockup/transform/mockupImageLayout';
import { placementSlotKey } from '@makeit-pod/core/placement/model/binding';
import type { CampaignArtworkBounds } from '@makeit-pod/core/placement/model/placement';
import type { Rect } from '@makeit-pod/core/shared/geometry/bounds';
import type { ImageSize } from '@/lib/artwork/imageCache';
import type {
  CampaignMockupDetail,
  CampaignPrintArea,
  SelectionItem,
} from '@/types/campaign.types';
import { mockupImageScale } from './campaignSlotPlacement';

export interface CampaignSlotArea {
  key: string;
  printArea: CampaignPrintArea | null;
  area: Rect;
  imageScale?: number;
}

const mockupImageFrameOf = (
  imageTransform: MockupImageTransform | null | undefined,
): MockupImageFrame | null =>
  imageTransform
    ? {
        x: imageTransform.x,
        y: imageTransform.y,
        width: imageTransform.width,
        height: imageTransform.height,
        fillMode: imageTransform.fillMode,
      }
    : null;

export const computeCampaignMockupLayout = (
  detail: Pick<CampaignMockupDetail, 'imageTransform'> | undefined,
  imageSize: ImageSize | null,
): MockupImageLayout =>
  computeMockupImageLayout(
    CAMPAIGN_CANVAS_SIZE,
    mockupImageFrameOf(detail?.imageTransform),
    imageSize?.width ?? 0,
    imageSize?.height ?? 0,
  );

export function listMockupSlotAreas(
  mockupId: string,
  detail: CampaignMockupDetail | undefined,
  layout: MockupImageLayout,
  imageSize: ImageSize | null,
): CampaignSlotArea[] {
  const printAreas = detail?.printAreas ?? [];
  if (printAreas.length > 0) {
    return printAreas.map((printArea) => ({
      key: placementSlotKey({ mockupId, printAreaId: printArea.id }),
      printArea,
      area: {
        x: printArea.left,
        y: printArea.top,
        width: printArea.width,
        height: printArea.height,
      },
    }));
  }
  const key = placementSlotKey({ mockupId, printAreaId: null });
  if (!imageSize) {
    return [
      {
        key,
        printArea: null,
        area: { x: 0, y: 0, width: CAMPAIGN_CANVAS_SIZE, height: CAMPAIGN_CANVAS_SIZE },
      },
    ];
  }
  return [
    {
      key,
      printArea: null,
      area: resolveMockupImageRect(layout),
      imageScale: mockupImageScale(layout, imageSize),
    },
  ];
}

export const slotBoundsOf = (slot: CampaignSlotArea): CampaignArtworkBounds => ({
  width: slot.area.width,
  height: slot.area.height,
});

export const toMockupId = (id: string) => {
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

export async function resolveMockupSlotAreas(
  item: SelectionItem,
  detail: CampaignMockupDetail,
  getImageSize: (url: string) => Promise<ImageSize | null>,
): Promise<CampaignSlotArea[]> {
  const imageSize =
    detail.printAreas.length > 0 || !item.thumbnail ? null : await getImageSize(item.thumbnail);
  const layout = computeCampaignMockupLayout(detail, imageSize);
  return listMockupSlotAreas(item.id, detail, layout, imageSize);
}
