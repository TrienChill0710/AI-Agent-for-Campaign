import type Konva from 'konva';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import {
  getSkewedLocalCorners,
  type Pt2,
  type SkewFactors,
} from '@makeit-pod/core/mockup/transform/skewFrame';

const DEGENERATE_EPS = 1e-6;

const ANCHOR_UNIT: Record<string, Pt2> = {
  'top-left': { x: 0, y: 0 },
  'top-center': { x: 0.5, y: 0 },
  'top-right': { x: 1, y: 0 },
  'middle-left': { x: 0, y: 0.5 },
  'middle-right': { x: 1, y: 0.5 },
  'bottom-left': { x: 0, y: 1 },
  'bottom-center': { x: 0.5, y: 1 },
  'bottom-right': { x: 1, y: 1 },
};

export interface PrintAreaSkewResizeDrag {
  rotation: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  skewY: number;
  frameW: number;
  frameH: number;
  bodyW: number;
  bodyH: number;
  fixedFramePoint: Pt2;
  drag: Pt2;
  fixed: Pt2;
  pin: Pt2;
  grab: Pt2;
}

export interface PrintAreaSkewResizeResult {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  skewY: number;
}

const signOf = (value: number) => (value < 0 ? -1 : 1);

const atLeast = (factor: number, min: number) =>
  Math.abs(factor) < min ? signOf(factor) * min : factor;

export function createPrintAreaSkewResizeDrag(
  node: Konva.Node,
  anchorName: string,
  pointerInParent: Pt2,
): PrintAreaSkewResizeDrag | null {
  const unit = ANCHOR_UNIT[anchorName];
  if (!unit) return null;

  const width = node.width();
  const height = node.height();
  if (width < DEGENERATE_EPS || height < DEGENERATE_EPS) return null;

  const factors: SkewFactors = {
    scaleX: node.scaleX(),
    scaleY: node.scaleY(),
    skewX: node.skewX(),
    skewY: node.skewY(),
  };

  const corners = getSkewedLocalCorners(width, height, factors);
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const frameW = Math.max(...xs) - minX;
  const frameH = Math.max(...ys) - minY;
  if (frameW < DEGENERATE_EPS || frameH < DEGENERATE_EPS) return null;

  const fixed = { x: 1 - unit.x, y: 1 - unit.y };
  const fixedFramePoint = {
    x: minX + fixed.x * frameW,
    y: minY + fixed.y * frameH,
  };

  const rotation = node.rotation();
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const pin = {
    x: node.x() + fixedFramePoint.x * cos - fixedFramePoint.y * sin,
    y: node.y() + fixedFramePoint.x * sin + fixedFramePoint.y * cos,
  };

  const dx = pointerInParent.x - pin.x;
  const dy = pointerInParent.y - pin.y;

  return {
    rotation,
    scaleX: factors.scaleX,
    scaleY: factors.scaleY,
    skewX: factors.skewX,
    skewY: factors.skewY,
    frameW,
    frameH,
    bodyW: Math.abs(factors.scaleX * width),
    bodyH: Math.abs(factors.scaleY * height),
    fixedFramePoint,
    drag: unit,
    fixed,
    pin,
    grab: {
      x: dx * cos + dy * sin - (unit.x - fixed.x) * frameW,
      y: -dx * sin + dy * cos - (unit.y - fixed.y) * frameH,
    },
  };
}

export function resolvePrintAreaSkewResizeDrag(
  drag: PrintAreaSkewResizeDrag,
  pointerInParent: Pt2,
): PrintAreaSkewResizeResult {
  const rad = (drag.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = pointerInParent.x - drag.pin.x;
  const dy = pointerInParent.y - drag.pin.y;
  const fx = dx * cos + dy * sin - drag.grab.x;
  const fy = -dx * sin + dy * cos - drag.grab.y;

  const da = drag.drag.x - drag.fixed.x;
  const db = drag.drag.y - drag.fixed.y;

  const minGx = PRINT_AREA_MIN_SIZE / drag.bodyW;
  const minGy = PRINT_AREA_MIN_SIZE / drag.bodyH;

  let gx = 1;
  let gy = 1;

  if (da !== 0 && db !== 0) {
    const ratio = atLeast(
      ((da * fx) / drag.frameW + (db * fy) / drag.frameH) / 2,
      Math.max(minGx, minGy),
    );
    gx = ratio;
    gy = ratio;
  } else if (da !== 0) {
    gx = atLeast((da * fx) / drag.frameW, minGx);
  } else if (db !== 0) {
    gy = atLeast((db * fy) / drag.frameH, minGy);
  }

  const px = gx * drag.fixedFramePoint.x;
  const py = gy * drag.fixedFramePoint.y;

  return {
    x: drag.pin.x - (px * cos - py * sin),
    y: drag.pin.y - (px * sin + py * cos),
    scaleX: gx * drag.scaleX,
    scaleY: gy * drag.scaleY,
    skewX: (gx / gy) * drag.skewX,
    skewY: (gy / gx) * drag.skewY,
  };
}
