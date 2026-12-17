import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';

/** Draw the artwork into a print area's local space, honouring rotation and flips (negative scale). */
export function drawArtworkToPrintAreaCanvas(
  context: CanvasRenderingContext2D,
  transform: CampaignArtworkTransform,
  image: CanvasImageSource,
): void {
  const flipX = transform.scaleX < 0;
  const flipY = transform.scaleY < 0;

  context.save();
  context.translate(transform.x, transform.y);
  context.rotate((transform.rotation * Math.PI) / 180);
  context.translate(flipX ? transform.width : 0, flipY ? transform.height : 0);
  context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  context.drawImage(image, 0, 0, transform.width, transform.height);
  context.restore();
}
