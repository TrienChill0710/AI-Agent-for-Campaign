'use client';

import type Konva from 'konva';
import type { PerspectiveCornerQuad, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { nodeLocalPointToLayerLocal } from '@/lib/editor/nodeLocalToLayerLocal';
import type {
  PerspectiveParams,
  Pt2D,
} from '@makeit-pod/core/shared/geometry/perspectiveProjection';
import { getPrintAreaPerspectiveCorners } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';

export function getPrintAreaLocalFrame(node: Konva.Rect | null, printArea: PrintAreaData) {
  return {
    w: node?.width() ?? printArea.width,
    h: node?.height() ?? printArea.height,
  };
}

export function getPrintAreaLocalPerspectiveCorners(
  printArea: PrintAreaData,
  options?: {
    node?: Konva.Rect | null;
    liveCorners?: PerspectiveCornerQuad | null;
    fallbackParams?: PerspectiveParams | null;
  },
): PerspectiveCornerQuad {
  return getPrintAreaPerspectiveCorners(printArea, {
    size: getPrintAreaLocalFrame(options?.node ?? null, printArea),
    liveCorners: options?.liveCorners,
    fallbackParams: options?.fallbackParams,
  });
}

export function layerLocalPointToNodeLocal(
  node: Konva.Node,
  sourceLayer: Konva.Layer,
  layerPoint: Pt2D,
): Pt2D {
  const abs = sourceLayer.getAbsoluteTransform().point(layerPoint);
  return node.getAbsoluteTransform().copy().invert().point(abs);
}

export function nodeLocalPointToTargetLayerLocal(
  node: Konva.Node,
  point: Pt2D,
  targetLayer: Konva.Layer,
): Pt2D {
  return nodeLocalPointToLayerLocal(node, point, targetLayer);
}

export function nodeLocalQuadToTargetLayerLocal(
  node: Konva.Node,
  corners: PerspectiveCornerQuad,
  targetLayer: Konva.Layer,
): PerspectiveCornerQuad {
  return corners.map((corner) =>
    nodeLocalPointToTargetLayerLocal(node, corner, targetLayer),
  ) as PerspectiveCornerQuad;
}
