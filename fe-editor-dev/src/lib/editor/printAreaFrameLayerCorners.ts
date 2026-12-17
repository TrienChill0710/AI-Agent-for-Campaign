import type Konva from 'konva';
import {
  getSkewFrameLocalCorners,
  type SkewFrameCorners,
} from '@makeit-pod/core/mockup/transform/skewFrame';
import { nodeLocalPointToLayerLocal } from '@/lib/editor/nodeLocalToLayerLocal';

/** The print area frame's corners (tl → tr → br → bl) in `targetLayer` local space. */
export function getPrintAreaFrameLayerCorners(
  node: Konva.Node,
  targetLayer: Konva.Layer,
): SkewFrameCorners {
  const corners = getSkewFrameLocalCorners(node.width(), node.height(), {
    scaleX: node.scaleX(),
    scaleY: node.scaleY(),
    skewX: node.skewX(),
    skewY: node.skewY(),
  });
  return corners.map((corner) =>
    nodeLocalPointToLayerLocal(node, corner, targetLayer),
  ) as SkewFrameCorners;
}
