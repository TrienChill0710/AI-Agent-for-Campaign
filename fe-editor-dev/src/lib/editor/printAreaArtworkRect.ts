import type Konva from 'konva';
import type { ArtworkFillMode, ArtworkPlacement } from '@makeit-pod/core/shared/geometry/fit';
import { layoutPrintAreaDesignImageInScaledGroup } from '@makeit-pod/core/placement/printAreaArtworkRect';

/** Imperative sync trong `onTransform` / `onDragMove` (PrintAreaNode / PrintAreaSkewNode). */
export function syncPrintAreaDesignImageForLiveRectScale(
  imageNode: Konva.Image,
  rw: number,
  rh: number,
  scaleX: number,
  scaleY: number,
  fillMode: ArtworkFillMode,
  placement: ArtworkPlacement,
): void {
  const img = imageNode.image();
  const imgW = img ? (img as HTMLImageElement).naturalWidth : 0;
  const imgH = img ? (img as HTMLImageElement).naturalHeight : 0;
  const layout = layoutPrintAreaDesignImageInScaledGroup(
    rw,
    rh,
    scaleX,
    scaleY,
    imgW,
    imgH,
    fillMode,
    placement,
  );
  imageNode.x(layout.x);
  imageNode.y(layout.y);
  imageNode.width(layout.width);
  imageNode.height(layout.height);
  imageNode.scaleX(1);
  imageNode.scaleY(1);
}
