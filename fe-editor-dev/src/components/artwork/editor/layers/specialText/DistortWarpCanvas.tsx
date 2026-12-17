'use client';

import { useMemo, useRef, useState } from 'react';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import { Group, Image as KonvaImage, Rect } from 'react-konva';

import { lerpScalar, smoothstep } from '@/components/artwork/editor/chrome/canvasUtils';
import type { BBox } from '@makeit-pod/core/artwork/layers/text/warp/engine/curveMath';
import { lerpPoint } from '@makeit-pod/core/artwork/layers/text/warp/engine/knotEditMath';
import type {
  EnvelopeCharacter,
  EnvelopeCurves,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/envelopeMath';
import type { DistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortTypes';
import { distortDragState } from '@/lib/artwork/warpText/distort/distortDragState';
import type { ArtworkTextAlign } from '@makeit-pod/core/artwork/engines/text/types';

const UV_EPSILON = 0.001;
const DISTORT_SOURCE_OVERSAMPLE = 1.5;

interface DistortWarpCanvasProps {
  text: string;
  characters: EnvelopeCharacter[];
  charWidths: number[];
  fontSize: number;
  fontFamily: string;
  fill: string;
  letterSpacing?: number;
  alignment?: ArtworkTextAlign;
  curves?: EnvelopeCurves | null;
  boundingBox?: BBox;
  renderOffset?: Point;
  distortPoints?: DistortPoints;
  zoom?: number;
  showBBox?: boolean;
}

export function DistortWarpCanvas({
  text,
  fontSize,
  fontFamily,
  fill,
  letterSpacing = 0,
  alignment = 'center',
  curves,
  boundingBox,
  renderOffset,
  distortPoints,
  zoom,
  showBBox = false,
}: DistortWarpCanvasProps) {
  const offsetX = renderOffset?.x ?? 0;
  const offsetY = renderOffset?.y ?? 0;

  const [displayPoints, setDisplayPoints] = useState<DistortPoints | undefined>(distortPoints);
  const livePointsRef = useRef<DistortPoints | undefined>(displayPoints);
  if (!distortDragState.active) livePointsRef.current = displayPoints;

  if (distortDragState.active && distortDragState.previewPoints) {
    livePointsRef.current = distortDragState.previewPoints;
  }

  const lastDistortImagePaintRef = useRef<number>(0);

  const prevPropPointsRef = useRef<DistortPoints | undefined>(distortPoints);
  if (!distortDragState.active && prevPropPointsRef.current !== distortPoints) {
    prevPropPointsRef.current = distortPoints;
    setDisplayPoints(distortPoints);
    livePointsRef.current = distortPoints;
  }

  const distortImageRef = useRef<DistortRenderResult | null>(null);
  const distortImage = useMemo(() => {
    const src = distortDragState.active ? livePointsRef.current : displayPoints;
    if (!src || !curves || typeof document === 'undefined') return null;
    const now = performance.now();
    if (now - lastDistortImagePaintRef.current >= 32) {
      lastDistortImagePaintRef.current = now;
      distortImageRef.current = renderDistortTextImage({
        text,
        width: curves.width,
        fontSize,
        fontFamily,
        fill,
        letterSpacing,
        alignment,
        curves,
        zoom,
      });
    }
    return distortImageRef.current;
  }, [displayPoints, curves, text, fontSize, fontFamily, fill, letterSpacing, alignment, zoom]);

  return (
    <Group x={offsetX} y={offsetY}>
      {showBBox && boundingBox && boundingBox.width > 0 && (
        <Rect
          x={boundingBox.x}
          y={boundingBox.y}
          width={boundingBox.width}
          height={boundingBox.height}
          stroke='#3b82f6'
          strokeWidth={1}
          dash={[4, 4]}
          listening={false}
        />
      )}

      {distortImage && (
        <KonvaImage
          image={distortImage.canvas}
          x={distortImage.x}
          y={distortImage.y}
          width={distortImage.width}
          height={distortImage.height}
          listening={false}
        />
      )}
    </Group>
  );
}

interface DistortRenderResult {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GlyphSourceRaster {
  sourceCanvas: HTMLCanvasElement;
  safeWidth: number;
  safeHeight: number;
  sourceContentLeft: number;
  sourceContentWidth: number;
  scaledFontSize: number;
}

const glyphSourceCache = new Map<string, GlyphSourceRaster>();
const GLYPH_CACHE_MAX = 12;

function getGlyphSourceRasterKey(params: {
  text: string;
  width: number;
  fontSize: number;
  fontFamily: string;
  fill: string;
  letterSpacing: number;
  alignment: ArtworkTextAlign;
  sourceScale: number;
}): string {
  return [
    params.text,
    params.width,
    params.fontSize,
    params.fontFamily,
    params.fill,
    params.letterSpacing,
    params.alignment,
    params.sourceScale,
  ].join('|');
}

function getGlyphSourceRaster(params: {
  text: string;
  width: number;
  fontSize: number;
  fontFamily: string;
  fill: string;
  letterSpacing: number;
  alignment: ArtworkTextAlign;
  curves: EnvelopeCurves;
  sourceScale: number;
  paddingRatioX: number;
  paddingRatioY: number;
  edgeRelax: number;
  edgeAspectFloor: number;
}): GlyphSourceRaster | null {
  const {
    text,
    width,
    fontSize,
    fontFamily,
    fill,
    letterSpacing,
    alignment,
    curves,
    sourceScale,
    paddingRatioX,
    paddingRatioY,
    edgeRelax,
    edgeAspectFloor,
  } = params;
  const cacheKey = getGlyphSourceRasterKey({
    text,
    width,
    fontSize,
    fontFamily,
    fill,
    letterSpacing,
    alignment,
    sourceScale,
  });
  const cached = glyphSourceCache.get(cacheKey);
  if (cached) return cached;

  const sourceCanvas = document.createElement('canvas');
  const sourceCtx = sourceCanvas.getContext('2d');
  if (!sourceCtx) return null;

  sourceCtx.font = `${fontSize}px ${fontFamily}`;
  const metrics = sourceCtx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.8;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.2;
  const rawTextWidth = measureSpacedTextWidth(sourceCtx, text, letterSpacing, metrics.width);
  const rawTextHeight = ascent + descent;
  const spanStats = sampleEnvelopeStats(
    curves,
    width,
    paddingRatioX,
    paddingRatioY,
    edgeRelax,
    edgeAspectFloor,
  );
  const innerWidth = Math.max(1, spanStats.usableWidth);
  const innerMinHeight = Math.max(1, spanStats.minSpan * (1 - paddingRatioY * 2));
  const fitScale = Math.min(
    1,
    innerWidth / Math.max(rawTextWidth, 1),
    innerMinHeight / Math.max(rawTextHeight, 1),
  );
  const scaledFontSize = Math.max(1, fontSize * fitScale);

  sourceCtx.font = `${scaledFontSize}px ${fontFamily}`;
  const scaledMetrics = sourceCtx.measureText(text);
  const scaledAscent = scaledMetrics.actualBoundingBoxAscent || scaledFontSize * 0.8;
  const scaledDescent = scaledMetrics.actualBoundingBoxDescent || scaledFontSize * 0.2;
  const spacedLetterSpacing = letterSpacing * fitScale;
  const scaledTextWidth = measureSpacedTextWidth(
    sourceCtx,
    text,
    spacedLetterSpacing,
    scaledMetrics.width,
  );
  const visualLeft = Math.max(scaledMetrics.actualBoundingBoxLeft || 0, 0);
  const visualRight = Math.max(
    scaledMetrics.actualBoundingBoxRight || scaledTextWidth,
    scaledTextWidth,
  );
  const visualTextWidth =
    spacedLetterSpacing === 0
      ? visualLeft + visualRight
      : scaledTextWidth + Math.max(visualLeft + visualRight - scaledMetrics.width, 0);
  const sourceInsetX = Math.max(10, Math.ceil(scaledFontSize * 0.18));
  const safeWidth = Math.max(1, Math.ceil(visualTextWidth + sourceInsetX * 2));
  const safeHeight = Math.max(1, Math.ceil(scaledAscent + scaledDescent + 8));
  const sourcePixelWidth = Math.max(1, Math.ceil(safeWidth * sourceScale));
  const sourcePixelHeight = Math.max(1, Math.ceil(safeHeight * sourceScale));
  sourceCanvas.width = sourcePixelWidth;
  sourceCanvas.height = sourcePixelHeight;

  sourceCtx.setTransform(sourceScale, 0, 0, sourceScale, 0, 0);
  sourceCtx.clearRect(0, 0, safeWidth, safeHeight);
  sourceCtx.font = `${scaledFontSize}px ${fontFamily}`;
  sourceCtx.fillStyle = fill;
  sourceCtx.textBaseline = 'alphabetic';

  const baseX = (() => {
    const visualStartX = sourceInsetX + visualLeft;
    switch (alignment) {
      case 'start':
      case 'justify':
        return visualStartX;
      case 'end':
        return safeWidth - sourceInsetX - visualTextWidth + visualLeft;
      default:
        return (safeWidth - visualTextWidth) / 2 + visualLeft;
    }
  })();
  const sourceContentLeft = baseX - visualLeft;
  const sourceContentWidth = Math.max(1, visualTextWidth);
  const baselineY = 4 + scaledAscent;

  if (letterSpacing === 0) {
    sourceCtx.fillText(text, baseX, baselineY);
  } else {
    let cursor = baseX;
    for (const char of Array.from(text)) {
      sourceCtx.fillText(char, cursor, baselineY);
      cursor += sourceCtx.measureText(char).width + spacedLetterSpacing;
    }
  }

  const result: GlyphSourceRaster = {
    sourceCanvas,
    safeWidth,
    safeHeight,
    sourceContentLeft,
    sourceContentWidth,
    scaledFontSize,
  };

  if (glyphSourceCache.size >= GLYPH_CACHE_MAX) {
    const oldestKey = glyphSourceCache.keys().next().value;
    if (oldestKey !== undefined) glyphSourceCache.delete(oldestKey);
  }
  glyphSourceCache.set(cacheKey, result);
  return result;
}

function renderDistortTextImage({
  text,
  width,
  fontSize,
  fontFamily,
  fill,
  letterSpacing,
  alignment,
  curves,
  zoom,
}: {
  text: string;
  width: number;
  fontSize: number;
  fontFamily: string;
  fill: string;
  letterSpacing: number;
  alignment: ArtworkTextAlign;
  curves: EnvelopeCurves;
  zoom?: number;
}): DistortRenderResult | null {
  const normalizedText = text || ' ';
  const rasterScale = getDistortRasterScale(zoom);
  const sourceScale = rasterScale * DISTORT_SOURCE_OVERSAMPLE;
  const paddingRatioX = 0;
  const paddingRatioY = 0.12;
  const edgeRelax = 0;
  const edgeAspectFloor = 0.9;

  const glyphSource = getGlyphSourceRaster({
    text: normalizedText,
    width,
    fontSize,
    fontFamily,
    fill,
    letterSpacing,
    alignment,
    curves,
    sourceScale,
    paddingRatioX,
    paddingRatioY,
    edgeRelax,
    edgeAspectFloor,
  });
  if (!glyphSource) return null;
  const { sourceCanvas, safeWidth, safeHeight, sourceContentLeft, sourceContentWidth } =
    glyphSource;

  const bounds = sampleCurveBounds(
    curves,
    width,
    paddingRatioX,
    paddingRatioY,
    edgeRelax,
    edgeAspectFloor,
  );
  const outputWidth = Math.max(1, Math.ceil(bounds.maxX - bounds.minX + 4));
  const outputHeight = Math.max(1, Math.ceil(bounds.maxY - bounds.minY + 4));
  const outputCanvas = document.createElement('canvas');
  const outputPixelWidth = Math.max(1, Math.ceil(outputWidth * rasterScale));
  const outputPixelHeight = Math.max(1, Math.ceil(outputHeight * rasterScale));
  outputCanvas.width = outputPixelWidth;
  outputCanvas.height = outputPixelHeight;
  const outputCtx = outputCanvas.getContext('2d');
  if (!outputCtx) return null;
  outputCtx.imageSmoothingEnabled = true;
  outputCtx.imageSmoothingQuality = 'medium';
  outputCtx.textRendering = 'geometricPrecision';
  outputCtx.setTransform(rasterScale, 0, 0, rasterScale, 0, 0);
  outputCtx.clearRect(0, 0, outputWidth, outputHeight);

  const columns = Math.max(80, Math.min(520, Math.ceil(sourceContentWidth / 1.6)));
  const rows = Math.max(28, Math.min(180, Math.ceil(safeHeight / 1.8)));
  for (let row = 0; row < rows; row++) {
    const v0 = clampUv(row / rows);
    const v1 = clampUv((row + 1) / rows);
    const sy0 = v0 * safeHeight;
    const sy1 = v1 * safeHeight;
    for (let col = 0; col < columns; col++) {
      const u0 = clampUv(col / columns);
      const u1 = clampUv((col + 1) / columns);
      const sx0 = sourceContentLeft + u0 * sourceContentWidth;
      const sx1 = sourceContentLeft + u1 * sourceContentWidth;
      const p00 = mapEnvelopePoint(
        curves,
        u0,
        v0,
        bounds.minX,
        bounds.minY,
        paddingRatioY,
        edgeRelax,
        edgeAspectFloor,
      );
      const p10 = mapEnvelopePoint(
        curves,
        u1,
        v0,
        bounds.minX,
        bounds.minY,
        paddingRatioY,
        edgeRelax,
        edgeAspectFloor,
      );
      const p01 = mapEnvelopePoint(
        curves,
        u0,
        v1,
        bounds.minX,
        bounds.minY,
        paddingRatioY,
        edgeRelax,
        edgeAspectFloor,
      );
      const p11 = mapEnvelopePoint(
        curves,
        u1,
        v1,
        bounds.minX,
        bounds.minY,
        paddingRatioY,
        edgeRelax,
        edgeAspectFloor,
      );

      drawTexturedTriangle(
        outputCtx,
        sourceCanvas,
        sourceScale,
        safeWidth,
        safeHeight,
        sx0,
        sy0,
        sx1,
        sy0,
        sx0,
        sy1,
        p00,
        p10,
        p01,
      );
      drawTexturedTriangle(
        outputCtx,
        sourceCanvas,
        sourceScale,
        safeWidth,
        safeHeight,
        sx1,
        sy0,
        sx1,
        sy1,
        sx0,
        sy1,
        p10,
        p11,
        p01,
      );
    }
  }

  return {
    canvas: outputCanvas,
    x: bounds.minX - 2,
    y: bounds.minY - 2,
    width: outputWidth,
    height: outputHeight,
  };
}

function sampleCurveBounds(
  curves: EnvelopeCurves,
  _width: number,
  paddingRatioX = 0,
  paddingRatioY = 0,
  edgeRelax = 0,
  edgeAspectFloor = 1,
) {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  const samples = 120;
  for (let i = 0; i <= samples; i++) {
    const u = remapWithPadding(i / samples, paddingRatioX);
    const topInset = mapEnvelopeRawPoint(curves, u, 0, paddingRatioY, edgeRelax, edgeAspectFloor);
    const bottomInset = mapEnvelopeRawPoint(
      curves,
      u,
      1,
      paddingRatioY,
      edgeRelax,
      edgeAspectFloor,
    );
    minX = Math.min(minX, topInset.x, bottomInset.x);
    maxX = Math.max(maxX, topInset.x, bottomInset.x);
    minY = Math.min(minY, topInset.y, bottomInset.y);
    maxY = Math.max(maxY, topInset.y, bottomInset.y);
  }
  return { minX, maxX, minY, maxY };
}

function mapEnvelopePoint(
  curves: EnvelopeCurves,
  u: number,
  v: number,
  offsetX: number,
  offsetY: number,
  paddingRatioY: number,
  edgeRelax: number,
  edgeAspectFloor: number,
): Point {
  const mapped = mapEnvelopeRawPoint(curves, u, v, paddingRatioY, edgeRelax, edgeAspectFloor);
  return {
    x: mapped.x - offsetX + 2,
    y: mapped.y - offsetY + 2,
  };
}

function sampleEnvelopeStats(
  curves: EnvelopeCurves,
  _width: number,
  paddingRatioX: number,
  paddingRatioY: number,
  edgeRelax: number,
  edgeAspectFloor: number,
) {
  let minSpan = Number.POSITIVE_INFINITY;
  let usableWidth = 0;
  let prevMid: Point | null = null;
  const samples = 160;
  for (let i = 0; i <= samples; i++) {
    const u = remapWithPadding(i / samples, paddingRatioX);
    const top = mapEnvelopeRawPoint(curves, u, 0, paddingRatioY, edgeRelax, edgeAspectFloor);
    const bottom = mapEnvelopeRawPoint(curves, u, 1, paddingRatioY, edgeRelax, edgeAspectFloor);
    const mid = lerpPoint(top, bottom, 0.5);
    minSpan = Math.min(minSpan, Math.hypot(bottom.x - top.x, bottom.y - top.y));
    if (prevMid) usableWidth += Math.hypot(mid.x - prevMid.x, mid.y - prevMid.y);
    prevMid = mid;
  }
  return { minSpan, usableWidth };
}

function mapEnvelopeRawPoint(
  curves: EnvelopeCurves,
  u: number,
  v: number,
  paddingRatioY: number,
  edgeRelax: number,
  edgeAspectFloor: number,
): Point {
  const relaxedU = relaxEdgeU(clamp01(u), edgeRelax);
  const top = curves.top(relaxedU);
  const bottom = curves.bottom(relaxedU);
  const innerTop = lerpPoint(top, bottom, paddingRatioY);
  const innerBottom = lerpPoint(top, bottom, 1 - paddingRatioY);
  const innerMid = lerpPoint(innerTop, innerBottom, 0.5);
  const halfVector = {
    x: (innerBottom.x - innerTop.x) / 2,
    y: (innerBottom.y - innerTop.y) / 2,
  };
  const centeredV = (clamp01(v) - 0.5) * 2;
  const edgeWeight = edgeInfluence(clamp01(u), edgeRelax);
  const aspectBlend = 1 - (1 - edgeAspectFloor) * edgeWeight;
  return {
    x: innerMid.x + halfVector.x * centeredV * aspectBlend,
    y: innerMid.y + halfVector.y * centeredV * aspectBlend,
  };
}

function measureSpacedTextWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number,
  measuredWidth: number,
) {
  if (letterSpacing === 0) return measuredWidth;
  return (
    Array.from(text).reduce((sum, char) => sum + ctx.measureText(char).width, 0) +
    letterSpacing * Math.max(0, Array.from(text).length - 1)
  );
}

function remapWithPadding(value: number, paddingRatio: number) {
  return clamp01(paddingRatio + (1 - paddingRatio * 2) * clamp01(value));
}

function clampUv(value: number) {
  return Math.min(Math.max(value, UV_EPSILON), 1 - UV_EPSILON);
}

function getDistortRasterScale(zoom?: number) {
  if (typeof window === 'undefined') return 3;
  const dpr = window.devicePixelRatio || 1;
  const effectiveZoom = Math.max(1, zoom ?? 1);
  const cappedDpr = Math.min(dpr, 2 / effectiveZoom);
  return Math.max(1.5, Math.min(5, cappedDpr));
}

function relaxEdgeU(u: number, amount: number) {
  const influence = edgeInfluence(u, amount);
  const softened = 0.5 + (u - 0.5) * 0.72;
  return clamp01(lerpScalar(u, softened, influence * 0.6));
}

function edgeInfluence(u: number, amount: number) {
  const safeAmount = Math.max(amount, 1e-4);
  const distToEdge = Math.min(u, 1 - u);
  return 1 - smoothstep(0, safeAmount, distToEdge);
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  sourceScale: number,
  logicalImageWidth: number,
  logicalImageHeight: number,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  sx2: number,
  sy2: number,
  p0: Point,
  p1: Point,
  p2: Point,
) {
  const det = sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1);
  if (Math.abs(det) < 1e-6) return;
  const targetArea = Math.abs((p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y));
  if (targetArea < 0.01) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.closePath();
  ctx.clip();

  const a = (p0.x * (sy1 - sy2) + p1.x * (sy2 - sy0) + p2.x * (sy0 - sy1)) / det;
  const b = (p0.y * (sy1 - sy2) + p1.y * (sy2 - sy0) + p2.y * (sy0 - sy1)) / det;
  const c = (p0.x * (sx2 - sx1) + p1.x * (sx0 - sx2) + p2.x * (sx1 - sx0)) / det;
  const d = (p0.y * (sx2 - sx1) + p1.y * (sx0 - sx2) + p2.y * (sx1 - sx0)) / det;
  const e =
    (p0.x * (sx1 * sy2 - sx2 * sy1) +
      p1.x * (sx2 * sy0 - sx0 * sy2) +
      p2.x * (sx0 * sy1 - sx1 * sy0)) /
    det;
  const f =
    (p0.y * (sx1 * sy2 - sx2 * sy1) +
      p1.y * (sx2 * sy0 - sx0 * sy2) +
      p2.y * (sx0 * sy1 - sx1 * sy0)) /
    det;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(
    image,
    0,
    0,
    logicalImageWidth * sourceScale,
    logicalImageHeight * sourceScale,
    0,
    0,
    logicalImageWidth,
    logicalImageHeight,
  );
  ctx.restore();
}

function clamp01(value: number) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}
