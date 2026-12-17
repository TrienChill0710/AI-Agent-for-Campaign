export const MIN_PERSPECTIVE_SOURCE_EDGE = 24;
export const MAX_PERSPECTIVE_SOURCE_EDGE = 4096;
export const PERSPECTIVE_SOURCE_BUCKET = 64;
export const MAX_LIVE_PERSPECTIVE_PIXEL_RATIO_MULTIPLIER = 4;

export interface PerspectiveSourceSize {
  sourceWidth: number;
  sourceHeight: number;
  outputWidth: number;
  outputHeight: number;
}

interface ComputePerspectiveSourceSizeArgs {
  renderWidth: number;
  renderHeight: number;
  devicePixelRatio: number;
  floor?: { width: number; height: number } | null;
}

export function computePerspectiveSourceSize({
  renderWidth,
  renderHeight,
  devicePixelRatio,
  floor,
}: ComputePerspectiveSourceSizeArgs): PerspectiveSourceSize {
  const outputWidth = Math.max(1, renderWidth);
  const outputHeight = Math.max(1, renderHeight);
  const dpr = Math.max(1, devicePixelRatio || 1);
  const minEdge = Math.max(1e-6, Math.min(outputWidth, outputHeight));
  const maxEdge = Math.max(outputWidth, outputHeight);
  const rawScale = Math.max(dpr, MIN_PERSPECTIVE_SOURCE_EDGE / minEdge);
  const cappedScale = Math.min(rawScale, MAX_PERSPECTIVE_SOURCE_EDGE / maxEdge);

  const bucket = (value: number) =>
    Math.max(
      PERSPECTIVE_SOURCE_BUCKET,
      Math.ceil((value * cappedScale) / PERSPECTIVE_SOURCE_BUCKET) * PERSPECTIVE_SOURCE_BUCKET,
    );

  return {
    sourceWidth: Math.max(bucket(outputWidth), floor?.width ?? 0),
    sourceHeight: Math.max(bucket(outputHeight), floor?.height ?? 0),
    outputWidth,
    outputHeight,
  };
}

export function buildPerspectiveSourceKey({
  sourceWidth,
  sourceHeight,
  naturalWidth,
  naturalHeight,
  layoutKey,
}: {
  sourceWidth: number;
  sourceHeight: number;
  naturalWidth: number;
  naturalHeight: number;
  layoutKey: string;
}) {
  return [sourceWidth, sourceHeight, naturalWidth, naturalHeight, layoutKey].join('|');
}

export function computePerspectiveRenderPixelRatio({
  sourceRenderWidth,
  sourceRenderHeight,
  quadRenderWidth,
  quadRenderHeight,
  devicePixelRatio,
}: {
  sourceRenderWidth: number;
  sourceRenderHeight: number;
  quadRenderWidth: number;
  quadRenderHeight: number;
  devicePixelRatio: number;
}) {
  const basePixelRatio = Math.max(1, devicePixelRatio || 1);
  const liveScaleX = sourceRenderWidth / Math.max(1, quadRenderWidth);
  const liveScaleY = sourceRenderHeight / Math.max(1, quadRenderHeight);
  const liveScale = Math.max(1, liveScaleX, liveScaleY);

  return basePixelRatio * Math.min(liveScale, MAX_LIVE_PERSPECTIVE_PIXEL_RATIO_MULTIPLIER);
}
