import type Konva from 'konva';

/**
 * Map a point from `node` local space to `targetLayer` local space so overlays on `ui`
 * align with nodes on `main` under a Stage that uses offset + scale (e.g. ANCHOR_PAD).
 */
export function nodeLocalPointToLayerLocal(
  node: Konva.Node,
  localPt: { x: number; y: number },
  targetLayer: Konva.Layer,
): { x: number; y: number } {
  const abs = node.getAbsoluteTransform().point(localPt);
  return targetLayer.getAbsoluteTransform().copy().invert().point(abs);
}
