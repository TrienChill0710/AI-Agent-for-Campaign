import type { MockupImageTransform } from '@makeit-pod/core/mockup/model/mockup';
import type { MockupImageLayout } from '@makeit-pod/core/mockup/transform/mockupImageLayout';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import type { CampaignArtworkTransforms } from '@makeit-pod/core/placement/model/placement';
import { CAMPAIGN_CANVAS_SIZE } from '@/constants/campaign.constants';
import { imageSizeOf, loadImageKeepingRemoteOnly } from '@/lib/artwork/imageCache';
import type { CampaignMockupDetail } from '@/types/campaign.types';
import {
  type CampaignSlotArea,
  computeCampaignMockupLayout,
  listMockupSlotAreas,
} from './campaignSlotAreas';
import { type CampaignSlotArtwork, slotArtworkOf } from './campaignSlotPages';
import { drawArtworkToPrintAreaCanvas } from './drawArtworkToPrintAreaCanvas';
import { drawPerspectiveArtwork } from './drawPerspectiveWarp';

const DEG = Math.PI / 180;

export interface CampaignPreviewScene {
  mockupImage: HTMLImageElement;
  artworkImage: HTMLImageElement | undefined;
  slotArtworkImages?: CampaignSlotArtwork<HTMLImageElement>;
  imageTransform: MockupImageTransform | null;
  layout: MockupImageLayout;
  slots: CampaignSlotArea[];
  transforms: CampaignArtworkTransforms;
}

export function drawCampaignPreview(
  context: CanvasRenderingContext2D,
  size: number,
  {
    mockupImage,
    artworkImage,
    slotArtworkImages,
    imageTransform,
    layout,
    slots,
    transforms,
  }: CampaignPreviewScene,
): void {
  context.save();
  context.scale(size / CAMPAIGN_CANVAS_SIZE, size / CAMPAIGN_CANVAS_SIZE);

  context.save();
  context.translate(layout.frame.x, layout.frame.y);
  context.rotate((imageTransform?.rotation ?? 0) * DEG);
  context.globalAlpha = (imageTransform?.opacity ?? 100) / 100;
  const crop = layout.image.crop;
  if (crop) {
    context.drawImage(
      mockupImage,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      layout.image.x,
      layout.image.y,
      layout.image.width,
      layout.image.height,
    );
  } else {
    context.drawImage(
      mockupImage,
      layout.image.x,
      layout.image.y,
      layout.image.width,
      layout.image.height,
    );
  }
  context.restore();

  for (const slot of slots) {
    const transform = transforms[slot.key];
    const slotImage = slotArtworkOf(slotArtworkImages, slot.key, artworkImage);
    if (!transform || !slotImage) continue;

    if (
      slot.printArea &&
      drawPerspectiveArtwork(
        context,
        slot.printArea,
        transform,
        slotImage,
        size / CAMPAIGN_CANVAS_SIZE,
      )
    ) {
      continue;
    }

    context.save();
    context.translate(slot.area.x, slot.area.y);
    if (slot.printArea) {
      context.rotate(effectiveSkewRotation(slot.printArea) * DEG);
      context.scale(slot.printArea.scaleX, effectiveSkewScaleY(slot.printArea));
      context.transform(
        1,
        Math.tan(slot.printArea.skewY * DEG),
        Math.tan(slot.printArea.skewX * DEG),
        1,
        0,
        0,
      );
    }
    context.beginPath();
    context.rect(0, 0, slot.area.width, slot.area.height);
    context.clip();
    drawArtworkToPrintAreaCanvas(context, transform, slotImage);
    context.restore();
  }

  context.restore();
}

export interface RenderCampaignPreviewInput {
  mockupId: string;
  mockupUrl: string;
  artworkUrl: string;
  slotArtworkUrls?: CampaignSlotArtwork<string>;
  detail: CampaignMockupDetail | undefined;
  transforms: CampaignArtworkTransforms;
}

export async function renderCampaignPreviewDataUrl(
  size: number,
  {
    mockupId,
    mockupUrl,
    artworkUrl,
    slotArtworkUrls,
    detail,
    transforms,
  }: RenderCampaignPreviewInput,
  type = 'image/png',
  quality?: number,
): Promise<string | null> {
  const [mockupImage, artworkImage] = await Promise.all([
    loadImageKeepingRemoteOnly(mockupUrl),
    loadImageKeepingRemoteOnly(artworkUrl),
  ]);
  const imageSize = imageSizeOf(mockupImage);
  const layout = computeCampaignMockupLayout(detail, imageSize);
  const slots = listMockupSlotAreas(mockupId, detail, layout, imageSize);
  const slotArtworkImages: Record<string, HTMLImageElement | null> = {};
  for (const slot of slots) {
    const url = slotArtworkOf(slotArtworkUrls, slot.key, artworkUrl);
    if (!url) slotArtworkImages[slot.key] = null;
    else if (url === artworkUrl) slotArtworkImages[slot.key] = artworkImage;
    else slotArtworkImages[slot.key] = await loadImageKeepingRemoteOnly(url).catch(() => null);
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return null;

  drawCampaignPreview(context, size, {
    mockupImage,
    artworkImage,
    slotArtworkImages,
    imageTransform: detail?.imageTransform ?? null,
    layout,
    slots,
    transforms,
  });
  return canvas.toDataURL(type, quality);
}
