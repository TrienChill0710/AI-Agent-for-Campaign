import {
  PA_CORNER_ANCHOR,
  PA_CORNER_RADIUS,
  PA_CORNER_STROKE_WIDTH,
  PA_EDGE_CORNER_RADIUS,
  PA_EDGE_PILL_H,
  PA_EDGE_PILL_W,
  PA_EDGE_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
} from '@/lib/editor/printAreaHandleStyles';

/** Props chung cho 4 Rect handle góc (Skew overlay / custom anchors) — sync với PA_* tokens. */
export const PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS = {
  width: PA_CORNER_ANCHOR,
  height: PA_CORNER_ANCHOR,
  offsetX: PA_CORNER_ANCHOR / 2,
  offsetY: PA_CORNER_ANCHOR / 2,
  cornerRadius: PA_CORNER_RADIUS,
  fill: PA_HANDLE_FILL,
  stroke: PA_HANDLE_BRAND,
  strokeWidth: PA_CORNER_STROKE_WIDTH,
  strokeScaleEnabled: false,
  hitStrokeWidth: 8,
  visible: false,
} as const;

/** Props chung cho 4 Rect pill cạnh. */
export const PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS = {
  width: PA_EDGE_PILL_W,
  height: PA_EDGE_PILL_H,
  offsetX: PA_EDGE_PILL_W / 2,
  offsetY: PA_EDGE_PILL_H / 2,
  cornerRadius: PA_EDGE_CORNER_RADIUS,
  fill: PA_HANDLE_FILL,
  stroke: PA_HANDLE_BRAND,
  strokeWidth: PA_EDGE_STROKE_WIDTH,
  strokeScaleEnabled: false,
  hitStrokeWidth: 10,
  visible: false,
} as const;
