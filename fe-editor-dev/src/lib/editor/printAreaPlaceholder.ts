import {
  applyHomography,
  boxQuad,
  homographyFromQuads,
  type Quad,
} from '@makeit-pod/core/shared/geometry/homography';

export const PRINT_AREA_PLACEHOLDER_FILL = '#67B3FF';

const MARK_COLOR = '#FFFFFF';
const REFERENCE_SIZE = 150;
const GRID_COUNT = 10;
const GRID_INSET = 6;
const MARK_PITCH = 14.6364;
const MARK_SIZE = 6.2727;
const MARK_STROKE_RATIO = 1.56818 / MARK_SIZE;
const REFERENCE_QUAD = boxQuad(REFERENCE_SIZE, REFERENCE_SIZE);

type Pt = Quad[number];

function strokeArm(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, crossArmLength: number) {
  ctx.lineWidth = crossArmLength * MARK_STROKE_RATIO;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

/** Paints the empty print area pattern stretched onto `quad` (tl → tr → br → bl). */
export function paintPrintAreaPlaceholder(ctx: CanvasRenderingContext2D, quad: Quad) {
  const toQuad = homographyFromQuads(REFERENCE_QUAD, quad);
  if (!toQuad) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(quad[0].x, quad[0].y);
  ctx.lineTo(quad[1].x, quad[1].y);
  ctx.lineTo(quad[2].x, quad[2].y);
  ctx.lineTo(quad[3].x, quad[3].y);
  ctx.closePath();
  ctx.fillStyle = PRINT_AREA_PLACEHOLDER_FILL;
  ctx.fill();

  ctx.strokeStyle = MARK_COLOR;
  ctx.lineCap = 'butt';
  const half = MARK_SIZE / 2;
  for (let row = 0; row < GRID_COUNT; row++) {
    const cy = GRID_INSET + row * MARK_PITCH + half;
    for (let col = 0; col < GRID_COUNT; col++) {
      const cx = GRID_INSET + col * MARK_PITCH + half;
      const left = applyHomography(toQuad, { x: cx - half, y: cy });
      const right = applyHomography(toQuad, { x: cx + half, y: cy });
      const top = applyHomography(toQuad, { x: cx, y: cy - half });
      const bottom = applyHomography(toQuad, { x: cx, y: cy + half });
      strokeArm(ctx, left, right, Math.hypot(bottom.x - top.x, bottom.y - top.y));
      strokeArm(ctx, top, bottom, Math.hypot(right.x - left.x, right.y - left.y));
    }
  }
  ctx.restore();
}
