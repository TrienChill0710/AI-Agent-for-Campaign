export function ensureCanvasBackingSize(
  canvas: HTMLCanvasElement | null | undefined,
  width: number,
  height: number,
): HTMLCanvasElement {
  const target = canvas ?? document.createElement('canvas');
  const nextWidth = Math.max(1, Math.round(width));
  const nextHeight = Math.max(1, Math.round(height));

  if (target.width !== nextWidth) target.width = nextWidth;
  if (target.height !== nextHeight) target.height = nextHeight;

  return target;
}

export function prepareLogicalSourceCanvas({
  canvas,
  logicalWidth,
  logicalHeight,
  pixelRatio,
}: {
  canvas: HTMLCanvasElement | null | undefined;
  logicalWidth: number;
  logicalHeight: number;
  pixelRatio: number;
}): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D | null } {
  const ratio = Math.max(1, pixelRatio);
  const safeWidth = Math.max(1, logicalWidth);
  const safeHeight = Math.max(1, logicalHeight);
  const target = ensureCanvasBackingSize(canvas, safeWidth * ratio, safeHeight * ratio);

  const context = target.getContext('2d');
  if (context) {
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, safeWidth, safeHeight);
  }

  return { canvas: target, context };
}
