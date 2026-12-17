import { BUYER_PREVIEW_STAGE_SIZE } from '@/constants/artworkPersonalize.constants';

export type BuyerPreviewStageSize = {
  width: number;
  height: number;
  scale: number;
};

export function resolveBuyerPreviewStageSize(
  layout: { width: number; height: number },
  size = BUYER_PREVIEW_STAGE_SIZE,
): BuyerPreviewStageSize {
  const layoutWidth = Math.max(layout.width, 1);
  const layoutHeight = Math.max(layout.height, 1);
  const scale = Math.min(size / layoutWidth, size / layoutHeight);
  return {
    width: layoutWidth * scale,
    height: layoutHeight * scale,
    scale,
  };
}
