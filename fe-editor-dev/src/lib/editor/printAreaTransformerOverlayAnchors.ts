import type Konva from 'konva';

/** 8 anchor resize của Konva.Transformer (không gồm rotater). */
const PRINT_AREA_TRANSFORM_RESIZE_ANCHOR_NAMES = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
] as const;

export function findTransformerResizeAnchorAt(
  tr: Konva.Transformer,
  point: { x: number; y: number },
): Konva.Rect | null {
  let best: Konva.Rect | null = null;
  let bestD2 = Infinity;

  for (const name of PRINT_AREA_TRANSFORM_RESIZE_ANCHOR_NAMES) {
    const anchor = tr.findOne(`.${name}`) as Konva.Rect | null;
    if (!anchor) continue;
    const ap = anchor.getAbsolutePosition();
    const d2 = (ap.x - point.x) ** 2 + (ap.y - point.y) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = anchor;
    }
  }

  return best;
}
