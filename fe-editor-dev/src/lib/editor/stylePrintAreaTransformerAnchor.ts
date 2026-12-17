import type Konva from 'konva';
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
  PA_TRANSFORMER_PADDING,
} from '@/lib/editor/printAreaHandleStyles';

const pad = PA_TRANSFORMER_PADDING;
const corner = PA_CORNER_ANCHOR;

/** Styling anchor mặc định của Konva.Transformer cho print area (padding, pill, rotater ẩn). */
export function stylePrintAreaTransformerAnchor(anchor: Konva.Rect, hideAllVisuals: boolean) {
  if (hideAllVisuals) {
    anchor.setAttrs({
      stroke: 'transparent',
      fill: 'transparent',
      strokeWidth: 0,
      hitStrokeWidth: 0,
    });
    anchor.listening(false);
    return;
  }

  anchor.listening(true);
  anchor.stroke(PA_HANDLE_BRAND);
  anchor.fill(PA_HANDLE_FILL);

  const name = anchor.name().split(' ')[0];
  switch (name) {
    case 'top-left':
      anchor.setAttrs({
        width: corner,
        height: corner,
        offsetX: corner / 2 + pad,
        offsetY: corner / 2 + pad,
        cornerRadius: PA_CORNER_RADIUS,
        strokeWidth: PA_CORNER_STROKE_WIDTH,
      });
      break;
    case 'top-right':
      anchor.setAttrs({
        width: corner,
        height: corner,
        offsetX: corner / 2 - pad,
        offsetY: corner / 2 + pad,
        cornerRadius: PA_CORNER_RADIUS,
        strokeWidth: PA_CORNER_STROKE_WIDTH,
      });
      break;
    case 'bottom-left':
      anchor.setAttrs({
        width: corner,
        height: corner,
        offsetX: corner / 2 + pad,
        offsetY: corner / 2 - pad,
        cornerRadius: PA_CORNER_RADIUS,
        strokeWidth: PA_CORNER_STROKE_WIDTH,
      });
      break;
    case 'bottom-right':
      anchor.setAttrs({
        width: corner,
        height: corner,
        offsetX: corner / 2 - pad,
        offsetY: corner / 2 - pad,
        cornerRadius: PA_CORNER_RADIUS,
        strokeWidth: PA_CORNER_STROKE_WIDTH,
      });
      break;
    case 'top-center':
      anchor.setAttrs({
        width: PA_EDGE_PILL_W,
        height: PA_EDGE_PILL_H,
        offsetX: PA_EDGE_PILL_W / 2,
        offsetY: PA_EDGE_PILL_H / 2 + pad,
        cornerRadius: PA_EDGE_CORNER_RADIUS,
        strokeWidth: PA_EDGE_STROKE_WIDTH,
      });
      break;
    case 'bottom-center':
      anchor.setAttrs({
        width: PA_EDGE_PILL_W,
        height: PA_EDGE_PILL_H,
        offsetX: PA_EDGE_PILL_W / 2,
        offsetY: PA_EDGE_PILL_H / 2 - pad,
        cornerRadius: PA_EDGE_CORNER_RADIUS,
        strokeWidth: PA_EDGE_STROKE_WIDTH,
      });
      break;
    case 'middle-left':
      anchor.setAttrs({
        width: PA_EDGE_PILL_H,
        height: PA_EDGE_PILL_W,
        offsetX: PA_EDGE_PILL_H / 2 + pad,
        offsetY: PA_EDGE_PILL_W / 2,
        cornerRadius: PA_EDGE_CORNER_RADIUS,
        strokeWidth: PA_EDGE_STROKE_WIDTH,
      });
      break;
    case 'middle-right':
      anchor.setAttrs({
        width: PA_EDGE_PILL_H,
        height: PA_EDGE_PILL_W,
        offsetX: PA_EDGE_PILL_H / 2 - pad,
        offsetY: PA_EDGE_PILL_W / 2,
        cornerRadius: PA_EDGE_CORNER_RADIUS,
        strokeWidth: PA_EDGE_STROKE_WIDTH,
      });
      break;
    case 'rotater':
      anchor.setAttrs({
        width: corner,
        height: corner,
        offsetX: corner / 2,
        offsetY: corner / 2,
        cornerRadius: PA_CORNER_RADIUS,
        strokeWidth: PA_CORNER_STROKE_WIDTH,
      });
      break;
    default:
      break;
  }
}
