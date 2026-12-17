import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import { createCanvas, getCanvasContext } from '@/lib/artwork/textEngine/utils/canvas';
import { drawPathCommands } from '@/lib/artwork/textEngine/render/pathCanvasRenderer';
import {
  type GradientSpan,
  type ShadowPadding,
  type ShadowPaint,
  type ShadowParams,
  DROP_BLUR_PASSES,
  getBlockOutlineRadius,
  getDropBlurNormalized,
  getBlockShadowInset,
  getDetailed3dTextVector,
  getDropBlurRadius,
  getShadowInset,
  getShadowVector,
  toShadowPaint,
} from '@makeit-pod/core/artwork/engines/text/shadowGeometry';
import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';

function resolvePaint(
  ctx: CanvasRenderingContext2D,
  span: GradientSpan,
  paint: ShadowPaint,
): string | CanvasGradient {
  if (paint.mode === 'solid') return paint.color;
  const gradient = ctx.createLinearGradient(span.x, 0, span.x + span.width, 0);
  gradient.addColorStop(0, paint.start);
  gradient.addColorStop(1, paint.end);
  return gradient;
}

type RasterizedMask = {
  canvas: HTMLCanvasElement;
  offsetX: number;
  offsetY: number;
};

export function rasterizeMask(mask: TextMask, padding: ShadowPadding, scale = 1): RasterizedMask {
  const width = mask.bounds.width + padding.left + padding.right;
  const height = mask.bounds.height + padding.top + padding.bottom;
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = getCanvasContext(canvas);
  const offsetX = padding.left - mask.bounds.x;
  const offsetY = padding.top - mask.bounds.y;

  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  drawPathCommands(ctx, mask.paths, offsetX, offsetY);
  ctx.fill('nonzero');

  return { canvas, offsetX, offsetY };
}

function makeCanvas(width: number, height: number) {
  return createCanvas(width, height);
}

function tintMask(mask: HTMLCanvasElement, paint: ShadowPaint | string, span: GradientSpan) {
  const canvas = makeCanvas(mask.width, mask.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const resolved = typeof paint === 'string' ? { mode: 'solid' as const, color: paint } : paint;

  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = resolvePaint(ctx, span, resolved);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';

  return canvas;
}

type PixelBounds = { x: number; y: number; width: number; height: number };

function shrinkMask(mask: HTMLCanvasElement, inset: number, bounds: PixelBounds) {
  if (inset <= 0) return mask;

  const shrinkX = Math.min(inset, Math.max(0, bounds.width / 2 - 1));
  const shrinkY = Math.min(inset, Math.max(0, bounds.height / 2 - 1));

  if (shrinkX <= 0 && shrinkY <= 0) return mask;

  const canvas = makeCanvas(mask.width, mask.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return mask;

  const targetX = bounds.x + shrinkX;
  // The shadow feels slightly top-anchored rather than shrinking evenly from
  // the center, so preserve the top edge and shrink downward.
  const targetY = bounds.y;
  const targetWidth = Math.max(1, bounds.width - shrinkX * 2);
  const targetHeight = Math.max(1, bounds.height - shrinkY * 2);

  ctx.drawImage(
    mask,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    targetX,
    targetY,
    targetWidth,
    targetHeight,
  );

  return canvas;
}

type VectorMaskInput = {
  paths: PathCommand[][];
  bounds: TextMask['bounds'];
  offsetX: number;
  offsetY: number;
  scale: number;
};

export type ErosionSource = VectorMaskInput & { outline: PathCommand[][] };

function createErodedMask(width: number, height: number, source: ErosionSource, radius: number) {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(source.scale, source.scale);
  ctx.fillStyle = '#ffffff';
  drawPathCommands(ctx, source.paths, source.offsetX, source.offsetY);
  ctx.fill('nonzero');
  if (radius <= 0) return canvas;

  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = '#ffffff';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = (radius * 2) / source.scale;
  drawPathCommands(ctx, source.outline, source.offsetX, source.offsetY);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';

  return canvas;
}

function drawShadowLayer(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  dx: number,
  dy: number,
  blur: number,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (blur > 0) {
    ctx.filter = `blur(${blur}px)`;
  }
  ctx.drawImage(source, dx, dy);
  ctx.restore();
}

function shiftMask(mask: HTMLCanvasElement, dx: number, dy: number) {
  const canvas = makeCanvas(mask.width, mask.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(mask, dx, dy);
  return canvas;
}

function createDirectionalEdgeMask(
  mask: HTMLCanvasElement,
  dx: number,
  dy: number,
  thickness: number,
) {
  const distance = Math.hypot(dx, dy);
  const canvas = makeCanvas(mask.width, mask.height);
  const ctx = canvas.getContext('2d');
  if (!ctx || distance <= 0) return canvas;

  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(mask, (-dx / distance) * thickness, (-dy / distance) * thickness);
  ctx.globalCompositeOperation = 'source-over';

  return canvas;
}

const SHARP_EXTRUSION_COPIES = 16;

function getShadowStepCount(dx: number, dy: number) {
  return Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
}

function buildBlockColorMask(
  pxWidth: number,
  pxHeight: number,
  vector: VectorMaskInput,
  outlineWidth: number,
  fontSizeLogical: number,
  paint: ShadowPaint,
  span: GradientSpan,
) {
  const radius = getBlockOutlineRadius(outlineWidth, fontSizeLogical);
  const inset = getBlockShadowInset(outlineWidth, fontSizeLogical);
  const grow = Math.max(0, radius - inset);

  const canvas = makeCanvas(pxWidth, pxHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(vector.scale, vector.scale);
  const fillStyle = resolvePaint(
    ctx,
    { x: span.x / vector.scale, width: span.width / vector.scale },
    paint,
  );
  ctx.fillStyle = fillStyle;
  if (grow > 0) {
    ctx.strokeStyle = fillStyle;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = grow * 2;
    drawPathCommands(ctx, vector.paths, vector.offsetX, vector.offsetY);
    ctx.stroke();
  }
  drawPathCommands(ctx, vector.paths, vector.offsetX, vector.offsetY);
  ctx.fill('nonzero');

  return canvas;
}

const MIN_DROP_BLUR_PX = 6;
const MIN_DROP_RASTER_SCALE = 1 / 16;

function drawExtrusion(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  dx: number,
  dy: number,
) {
  const stepCount = getShadowStepCount(dx, dy);
  const sharpCopies = Math.min(SHARP_EXTRUSION_COPIES, stepCount);
  const doublings = Math.max(0, Math.ceil(Math.log2(stepCount / sharpCopies)));
  const copies = sharpCopies * 2 ** doublings;
  const unitX = dx / copies;
  const unitY = dy / copies;

  for (let i = 0; i < sharpCopies; i += 1) {
    ctx.drawImage(source, unitX * i, unitY * i);
  }
  for (let i = 0; i < doublings; i += 1) {
    const span = sharpCopies * 2 ** i;
    ctx.drawImage(ctx.canvas, unitX * span, unitY * span);
  }
  ctx.drawImage(source, dx, dy);
}

export function getDropShadowRasterScale(params: ShadowParams, scale: number): number {
  if (params.style !== 'drop' || params.blur <= 0) return scale;
  const dropBlur = getDropBlurRadius((params.fontSize * params.blur) / 100, params.blur);
  const smallestPass = dropBlur * DROP_BLUR_PASSES[DROP_BLUR_PASSES.length - 1].radius;
  if (smallestPass <= 0) return scale;
  return Math.max(MIN_DROP_RASTER_SCALE, Math.min(scale, MIN_DROP_BLUR_PX / smallestPass));
}

export function renderShadowCanvas(
  width: number,
  height: number,
  maskCanvas: HTMLCanvasElement,
  params: ShadowParams,
  vector: VectorMaskInput,
  span: GradientSpan,
): HTMLCanvasElement {
  const shadowCanvas = makeCanvas(width, height);
  const shadowCtx = shadowCanvas.getContext('2d');
  if (!shadowCtx) return shadowCanvas;

  const {
    style,
    color,
    offset,
    angle,
    blur: blurPercent,
    outlineWidth,
    fontSize,
    colorMode,
    gradientStart,
    gradientEnd,
  } = params;
  const paint = toShadowPaint(colorMode, color, gradientStart, gradientEnd);
  const { dx, dy } = getShadowVector(style, offset, angle, fontSize);
  const blur = (fontSize * blurPercent) / 100;
  const fontSizeLogical = fontSize / vector.scale;

  if (style === 'block' || style === 'outline') {
    const blockColorMask = buildBlockColorMask(
      width,
      height,
      vector,
      outlineWidth,
      fontSizeLogical,
      paint,
      span,
    );
    drawExtrusion(shadowCtx, blockColorMask, dx, dy);
    return shadowCanvas;
  }

  if (style === 'drop') {
    const inkBounds = {
      x: (vector.offsetX + vector.bounds.x) * vector.scale,
      y: (vector.offsetY + vector.bounds.y) * vector.scale,
      width: vector.bounds.width * vector.scale,
      height: vector.bounds.height * vector.scale,
    };
    const shadowBaseMask = shrinkMask(maskCanvas, getShadowInset(fontSize), inkBounds);
    const coloredMask = tintMask(shadowBaseMask, paint, span);

    if (blur <= 0) {
      drawShadowLayer(shadowCtx, coloredMask, dx, dy, 0, 1);
      return shadowCanvas;
    }

    const dropBlur = getDropBlurRadius(blur, blurPercent);
    const blurNormalized = getDropBlurNormalized(blurPercent);

    for (const pass of DROP_BLUR_PASSES) {
      drawShadowLayer(
        shadowCtx,
        coloredMask,
        dx,
        dy,
        Math.max(pass.minRadius, dropBlur * pass.radius),
        pass.alpha + blurNormalized * pass.alphaGain,
      );
    }
    return shadowCanvas;
  }

  const shiftedLineMask = shiftMask(maskCanvas, dx, dy);
  const lineFillMask = tintMask(shiftedLineMask, '#ffffff', span);
  const lineEdgeMask = tintMask(
    createDirectionalEdgeMask(shiftedLineMask, dx, dy, Math.max(1, fontSize * 0.026)),
    paint,
    span,
  );

  drawShadowLayer(shadowCtx, lineFillMask, 0, 0, 0, 1);
  drawShadowLayer(shadowCtx, lineEdgeMask, 0, 0, 0, 1);
  return shadowCanvas;
}

export function getDetailed3dInnerMask(
  width: number,
  height: number,
  baseMask: HTMLCanvasElement,
  source: ErosionSource,
  offset: number,
  angle: number,
  fontSize: number,
) {
  const innerMask = createErodedMask(width, height, source, Math.max(1, fontSize * 0.03));
  const textVector = getDetailed3dTextVector(offset, angle, fontSize);
  const shiftedInnerMask = shiftMask(innerMask, textVector.dx, textVector.dy);
  const clippedMask = makeCanvas(width, height);
  const clippedCtx = clippedMask.getContext('2d');
  if (!clippedCtx) return shiftedInnerMask;

  clippedCtx.drawImage(shiftedInnerMask, 0, 0);
  clippedCtx.globalCompositeOperation = 'destination-in';
  clippedCtx.drawImage(baseMask, 0, 0);
  clippedCtx.globalCompositeOperation = 'source-over';

  return clippedMask;
}

export function renderDetailed3dForeground(
  width: number,
  height: number,
  baseMask: HTMLCanvasElement,
  source: ErosionSource,
  primaryColor: ShadowPaint | string,
  secondaryColor: ShadowPaint | string,
  fontSize: number,
  span: GradientSpan,
) {
  const foregroundCanvas = makeCanvas(width, height);
  const foregroundCtx = foregroundCanvas.getContext('2d');
  if (!foregroundCtx) return foregroundCanvas;

  const primaryFrameMask = createErodedMask(width, height, source, Math.max(2, fontSize * 0.045));
  const secondaryShellMask = tintMask(baseMask, secondaryColor, span);
  const primaryFillMask = tintMask(primaryFrameMask, primaryColor, span);

  foregroundCtx.drawImage(secondaryShellMask, 0, 0);
  foregroundCtx.globalCompositeOperation = 'destination-out';
  foregroundCtx.drawImage(primaryFrameMask, 0, 0);
  foregroundCtx.globalCompositeOperation = 'source-over';
  foregroundCtx.drawImage(primaryFillMask, 0, 0);

  return foregroundCanvas;
}
