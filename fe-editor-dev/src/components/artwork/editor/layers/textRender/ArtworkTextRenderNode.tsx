'use client';

import type React from 'react';
import { useEffect, useMemo } from 'react';
import { Group, Image as KonvaImage, Shape } from 'react-konva';
import ArtworkTextArcCaret from '@/components/artwork/editor/layers/text/ArtworkTextArcCaret';
import ArtworkTextRectCaret from '@/components/artwork/editor/layers/text/ArtworkTextRectCaret';
import ArtworkTextPathMarks from '@/components/artwork/editor/layers/text/ArtworkTextPathMarks';
import ArtworkTextSelectionHighlight from '@/components/artwork/editor/layers/text/ArtworkTextSelectionHighlight';
import {
  caretCanvasWidth,
  getCircleTextCaretGeometry,
  getTextCaretGeometry,
} from '@makeit-pod/core/artwork/engines/text/caret';
import { getTextSelectionRects } from '@makeit-pod/core/artwork/engines/text/selection';
import type {
  ArtworkTextCircleWarpPayload,
  ArtworkTextWrapWarpPayload,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { renderVectorText } from '@/lib/artwork/textEngine/render/renderVectorText';
import { renderVectorTextPattern } from '@/lib/artwork/textEngine/effects/renderTextPattern';
import { buildTextMask } from '@makeit-pod/core/artwork/engines/text/mask';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

import {
  getDragLiveGeo,
  type ArtworkTextRenderMetrics,
  type ArtworkTextWarpMeta,
} from './textRenderHelpers';
import { verticalAlignOffset } from '@makeit-pod/core/artwork/layers/text/contentBox';
import { refreshKonvaAncestorCache } from '@/components/artwork/editor/layers/shared/refreshKonvaAncestorCache';
import { useTextRenderPipeline } from './useTextRenderPipeline';
import { wrapDragState } from '@/lib/artwork/warpText/wrap/wrapDragState';
import { textBaseGeometryCache } from '@/lib/artwork/textMeasurements';
import { waveCaretPaths, waveSelectionPaths } from '@/lib/artwork/warpText/wave/waveEditMarks';

const WAVE_SELECTION_FILL = '#badefe';

export type { ArtworkTextRenderMetrics, ArtworkTextWarpMeta } from './textRenderHelpers';

type ArtworkTextRenderNodeProps = {
  layer: ArtworkTextLayer;
  frameWidth: number;
  frameHeight: number;
  paddingLeft: number;
  paddingTop: number;
  paddingBottom?: number;
  zoom?: number;
  renderNonce?: number;
  caretIndex?: number | null;
  selectionEnd?: number | null;
  caretColor?: string;
  scaleTextSizingText?: string;
  onMeasure: (metrics: ArtworkTextRenderMetrics) => void;
  onWarpMeta?: (meta: ArtworkTextWarpMeta) => void;
  boundsOverride?: { x: number; y: number };
  onDragFrame?: (payload: {
    meta: ArtworkTextWarpMeta;
    metrics: ArtworkTextRenderMetrics;
    geometry: import('@makeit-pod/core/artwork/engines/text/types').TextGeometry;
  }) => void;
};

export default function ArtworkTextRenderNode({
  layer,
  frameWidth,
  frameHeight,
  paddingLeft,
  paddingTop,
  paddingBottom,
  zoom = 1,
  renderNonce = 0,
  caretIndex = null,
  selectionEnd = null,
  caretColor = '#000000',
  scaleTextSizingText,
  onMeasure,
  onWarpMeta,
  boundsOverride,
  onDragFrame,
}: ArtworkTextRenderNodeProps): React.ReactElement {
  const { renderState, effectiveGeo, effectiveBounds, textShapeRef, isPlainText } =
    useTextRenderPipeline({
      layer,
      renderNonce,
      zoom,
      boundsOverride,
      scaleTextSizingText,
      onMeasure,
      onWarpMeta,
      onDragFrame,
    });

  // Uploaded shape outline for clipping (Coons patch interior can bulge
  // outside concave shapes — clip the warped text to the shape polygon so
  // it stays inside the silhouette).
  const clipOutline =
    layer.warp.type === 'wrap'
      ? (layer.warp.payload as ArtworkTextWrapWarpPayload)?.uploadedShape?.outline
      : undefined;

  // During an uploaded-shape Bezier drag the fast path streams the live
  // silhouette via `wrapDragState.previewOutline` while the committed outline
  // only updates on drag-end. The clip must follow the LIVE outline — reading
  // it inside sceneFunc (at draw time) — otherwise the text warps to the new
  // shape but stays pinned inside the OLD silhouette ("shape doesn't move").
  const liveClipOutline = () =>
    layer.warp.type === 'wrap' &&
    wrapDragState.active &&
    wrapDragState.activeLayerId === layer.id &&
    wrapDragState.previewOutline
      ? wrapDragState.previewOutline
      : clipOutline;

  const transformProps = useMemo(
    () => ({
      x: frameWidth / 2,
      y: frameHeight / 2,
      offsetX: frameWidth / 2,
      offsetY: frameHeight / 2,
      scaleX: layer.transform.flipX ? -1 : 1,
      scaleY: layer.transform.flipY ? -1 : 1,
    }),
    [frameHeight, frameWidth, layer.transform.flipX, layer.transform.flipY],
  );

  const showVectorPattern =
    isPlainText && layer.pattern.enabled && layer.pattern.style !== 'none' && Boolean(renderState);
  const patternMask = useMemo(
    () => (showVectorPattern && effectiveGeo.paths ? buildTextMask(effectiveGeo) : null),
    [showVectorPattern, effectiveGeo],
  );

  useEffect(() => {
    if (renderState) refreshKonvaAncestorCache(textShapeRef.current);
  }, [renderState, textShapeRef]);

  if (!renderState) {
    return <Group listening={false} />;
  }

  const lineScale = effectiveGeo.lineRanges[0]?.fontScale ?? 1;
  const halfLeading = isPlainText
    ? ((effectiveGeo.metrics.lineHeightPx -
        (effectiveGeo.metrics.ascent + effectiveGeo.metrics.descent)) /
        2) *
      lineScale
    : 0;
  const contentOffsetX = isPlainText ? paddingLeft : paddingLeft - effectiveBounds.x;
  const contentOffsetY = isPlainText
    ? paddingTop +
      halfLeading +
      verticalAlignOffset(
        effectiveGeo,
        layer.layout.verticalAlign,
        frameHeight - paddingTop - (paddingBottom ?? 0),
        lineScale,
      )
    : paddingTop - effectiveBounds.y;

  const isCircleWarp = layer.warp.type === 'circle';
  const isWaveWarp = layer.warp.type === 'wave';
  const alignBox = { align: layer.layout.align, boxWidth: layer.width };
  const caretWidth = caretCanvasWidth(zoom);
  const hasSelection = caretIndex != null && selectionEnd != null && selectionEnd > caretIndex;
  const selectionRects =
    hasSelection && !isCircleWarp && !isWaveWarp
      ? getTextSelectionRects(effectiveGeo, caretIndex, selectionEnd, alignBox)
      : [];
  const rectCaret =
    caretIndex != null && !isCircleWarp && !isWaveWarp && !hasSelection
      ? getTextCaretGeometry(effectiveGeo, caretIndex, alignBox)
      : null;
  const arcCaret =
    caretIndex != null && isCircleWarp
      ? (() => {
          const payload = layer.warp.payload as ArtworkTextCircleWarpPayload;
          return getCircleTextCaretGeometry(
            effectiveGeo,
            caretIndex,
            payload.centerX,
            payload.centerY,
            payload.radius,
            payload.verticalAlign,
            layer.font.size,
            caretWidth,
          );
        })()
      : null;
  const waveBase = isWaveWarp && caretIndex != null ? textBaseGeometryCache.get(layer.id) : null;
  const waveSelection =
    waveBase && hasSelection
      ? waveSelectionPaths(layer, waveBase, caretIndex ?? 0, selectionEnd ?? 0)
      : [];
  const waveCaret =
    waveBase && !hasSelection ? waveCaretPaths(layer, waveBase, caretIndex ?? 0, caretWidth) : [];
  const { effects } = renderState;
  const effectImageProps = (effect: NonNullable<typeof effects.shadowCanvas>) => ({
    x: effect.x + contentOffsetX,
    y: effect.y + contentOffsetY,
    width: effect.width,
    height: effect.height,
  });

  return (
    <Group listening={false} {...transformProps}>
      <ArtworkTextSelectionHighlight
        rects={selectionRects}
        offsetX={contentOffsetX}
        offsetY={contentOffsetY}
      />
      <ArtworkTextPathMarks
        paths={waveSelection}
        offsetX={contentOffsetX}
        offsetY={contentOffsetY}
        fill={WAVE_SELECTION_FILL}
      />
      {effects.shadowCanvas ? (
        <KonvaImage
          {...effectImageProps(effects.shadowCanvas)}
          image={effects.shadowCanvas.canvas}
          listening={false}
        />
      ) : null}
      {effects.shadowForegroundCanvas ? (
        <KonvaImage
          {...effectImageProps(effects.shadowForegroundCanvas)}
          image={effects.shadowForegroundCanvas.canvas}
          listening={false}
        />
      ) : (
        <Shape
          ref={(node) => {
            textShapeRef.current = node;
          }}
          listening={false}
          sceneFunc={(context) => {
            const dragLiveGeo = getDragLiveGeo(layer.warp.type, layer.id);
            const geo = dragLiveGeo ?? effectiveGeo;
            context.save();
            context.translate(contentOffsetX, contentOffsetY);
            // Compound masking: when the outline has multiple sub-paths (e.g.
            // a rectangle with diagonal cuts creating 3 ribbon sections), draw
            // ALL sub-paths into one compound path and clip with the nonzero
            // (winding) rule. Text warps across the full outer container, but
            // only the parts inside the individual shapes stay visible —
            // characters crossing the cut/gap areas are hidden (split/slashed
            // effect). potrace emits genuine holes with reversed winding, so
            // nonzero still punches them while same-direction pieces (e.g. a
            // crown tip that overlaps its body) union instead of becoming
            // even-odd holes.
            if (clipOutline && clipOutline.points.length > 2) {
              const ctx = context as unknown as CanvasRenderingContext2D;
              const activeClip = liveClipOutline();
              const subPaths = activeClip?.subPaths;
              ctx.beginPath();
              if (subPaths && subPaths.length > 1) {
                for (const sp of subPaths) {
                  const pts = sp.points;
                  if (pts.length < 3) continue;
                  const p0 = pts[0];
                  if (p0) ctx.moveTo(p0.x, p0.y);
                  for (let i = 1; i < pts.length; i++) {
                    const p = pts[i];
                    if (p) ctx.lineTo(p.x, p.y);
                  }
                  ctx.closePath();
                }
                // Nonzero: visible inside union of sub-paths, hidden only in
                // gaps/reversed-winding holes.
                ctx.clip('nonzero');
              } else {
                // Single shape: legacy behavior.
                const pts = activeClip?.points ?? [];
                const p0 = pts[0];
                if (p0) ctx.moveTo(p0.x, p0.y);
                for (let i = 1; i < pts.length; i++) {
                  const p = pts[i];
                  if (p) ctx.lineTo(p.x, p.y);
                }
                ctx.closePath();
                ctx.clip();
              }
            }
            renderVectorText(context as unknown as CanvasRenderingContext2D, geo, layer);
            context.restore();
          }}
        />
      )}
      {patternMask ? (
        <Shape
          listening={false}
          sceneFunc={(context) => {
            context.save();
            context.translate(contentOffsetX, contentOffsetY);
            renderVectorTextPattern(
              context as unknown as CanvasRenderingContext2D,
              layer,
              patternMask,
            );
            context.restore();
          }}
        />
      ) : effects.patternCanvas ? (
        <KonvaImage
          {...effectImageProps(effects.patternCanvas)}
          image={effects.patternCanvas.canvas}
          listening={false}
        />
      ) : null}
      {effects.strokeCanvas ? (
        <KonvaImage
          {...effectImageProps(effects.strokeCanvas)}
          image={effects.strokeCanvas.canvas}
          listening={false}
        />
      ) : null}
      {rectCaret ? (
        <ArtworkTextRectCaret
          x={rectCaret.x + contentOffsetX}
          top={rectCaret.top + contentOffsetY}
          height={rectCaret.height}
          width={caretWidth}
          color={caretColor}
        />
      ) : null}
      <ArtworkTextPathMarks
        paths={waveCaret}
        offsetX={contentOffsetX}
        offsetY={contentOffsetY}
        fill={caretColor}
        blink
      />
      {arcCaret ? (
        <ArtworkTextArcCaret
          arc={{
            ...arcCaret,
            centerX: arcCaret.centerX + contentOffsetX,
            centerY: arcCaret.centerY + contentOffsetY,
          }}
          color={caretColor}
        />
      ) : null}
    </Group>
  );
}
