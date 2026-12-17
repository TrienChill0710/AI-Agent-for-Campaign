import type Konva from 'konva';
import {
  encodePrintAreaTransformAtRotation,
  type PrintAreaResizeStart,
  planPrintAreaResizeWithFixedSkew,
} from '@makeit-pod/core/mockup/transform/printAreaTransformEncoding';

export function applyPrintAreaResizeWithFixedSkew(
  node: Konva.Node,
  start: PrintAreaResizeStart,
): boolean {
  const m = node.getTransform().m;
  const attrs = planPrintAreaResizeWithFixedSkew(
    { a: m[0], b: m[1], c: m[2], d: m[3] },
    node.width(),
    node.height(),
    start,
    { x: node.x(), y: node.y() },
  );
  if (!attrs) return false;
  node.setAttrs(attrs);
  return true;
}

export function syncPrintAreaTransformerRotation(tr: Konva.Transformer, node: Konva.Node): void {
  if (tr.nodes().length !== 1) return;

  const parent = node.getParent();
  const rotation = (parent ? parent.getAbsoluteRotation() : 0) + node.rotation();
  const diff = ((((tr.rotation() - rotation) % 360) + 540) % 360) - 180;
  if (Math.abs(diff) < 1e-6) return;

  tr.rotation(rotation);
  tr.forceUpdate();
}

export function canonicalizePrintAreaNodeTransform(node: Konva.Node, rotationDeg: number): boolean {
  const m = node.getTransform().m;
  const encoding = encodePrintAreaTransformAtRotation(
    { a: m[0], b: m[1], c: m[2], d: m[3] },
    rotationDeg,
  );
  if (!encoding) return false;

  node.setAttrs(encoding);
  return true;
}
