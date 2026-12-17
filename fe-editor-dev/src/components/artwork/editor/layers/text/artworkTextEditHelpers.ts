import type React from 'react';

import {
  TEXT_FRAME_PADDING_BOTTOM,
  TEXT_FRAME_PADDING_LEFT,
  TEXT_FRAME_PADDING_RIGHT,
  TEXT_FRAME_PADDING_TOP,
} from '@makeit-pod/core/artwork/layers/text/textFrame';
import { editorCssFontFamily } from '@/lib/artwork/textEngine/utils/cssFontFamily';
import { letterSpacingToPx } from '@makeit-pod/core/artwork/engines/text/letterSpacing';
import { resolveLineHeightPx } from '@makeit-pod/core/artwork/engines/text/lineHeight';
import { getAutoLineHeightPercent } from '@/lib/artwork/textEngine/fonts/autoLineHeight';
import type { ScaleTextEditMetrics } from '@makeit-pod/core/artwork/layers/text/scaleTextEditMetrics';
import {
  isAutoHeightText,
  isScaleTextBox,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import {
  applyAncestorTransform,
  sumAncestorRotation,
} from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';

function toBoardSpaceTextLayer(
  layer: ArtworkTextLayer,
  ancestors: readonly ArtworkObjectLayer[],
): ArtworkTextLayer {
  if (ancestors.length === 0) return layer;
  const centerLocal = {
    x: layer.xCoordinate + layer.width / 2,
    y: layer.yCoordinate + layer.height / 2,
  };
  const centerBoard = applyAncestorTransform(ancestors, centerLocal);
  return {
    ...layer,
    xCoordinate: centerBoard.x - layer.width / 2,
    yCoordinate: centerBoard.y - layer.height / 2,
    rotation: (layer.rotation ?? 0) + sumAncestorRotation(ancestors),
  };
}

export function findEditingTextLayer(
  board: ArtworkLayoutItem,
  editingId: string | null,
): ArtworkTextLayer | null {
  if (!editingId) return null;
  const selectableLayers = (board.layers ?? []).filter(isSelectableArtworkLayer);
  const context = findNodeContext(selectableLayers, editingId);
  if (!context || !isArtworkTextLayer(context.layer)) return null;
  return toBoardSpaceTextLayer(context.layer, context.ancestors);
}

export function fitArchEditWidth(el: HTMLTextAreaElement, layer: ArtworkTextLayer): void {
  el.style.width = '0px';
  const width = Math.max(1, el.scrollWidth);
  el.style.width = `${width}px`;
  el.style.marginLeft = `${(Math.max(1, layer.width) - width) / 2}px`;
}

export function isArchWarp(layer: ArtworkTextLayer): boolean {
  return layer.warp.type === 'distort' || layer.warp.type === 'wave';
}

export function findEditingTextLayerInLayouts(
  layouts: readonly ArtworkLayoutItem[],
  editingId: string | null,
): { layer: ArtworkTextLayer; layout: ArtworkLayoutItem } | null {
  if (!editingId) return null;
  for (const layout of layouts) {
    const selectableLayers = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    const context = findNodeContext(selectableLayers, editingId);
    if (context && isArtworkTextLayer(context.layer)) {
      return { layer: context.layer, layout };
    }
  }
  return null;
}

export function getTextEditChangeHandler(
  layoutId: string,
  layer: ArtworkTextLayer,
): React.ChangeEventHandler<HTMLTextAreaElement> | undefined {
  if (editModelOf(layer.warp.type) !== 'live') return undefined;
  return (e) => {
    useArtworkEditorStore
      .getState()
      .updateTextContent(layoutId, layer.id, { text: e.target.value });
  };
}

export function autosizePlainText(el: HTMLTextAreaElement, layer: ArtworkTextLayer): void {
  if (layer.warp.type !== 'none') return;
  const renderFontSize = Number.parseFloat(el.style.fontSize) || layer.font.size;
  el.style.height = '0px';
  const contentHeight = el.scrollHeight - TEXT_FRAME_PADDING_TOP - TEXT_FRAME_PADDING_BOTTOM;
  const height = Math.max(renderFontSize, contentHeight);
  el.style.height = `${height}px`;
  const boxHeight = isAutoHeightText(layer) ? height : Math.max(0, layer.height);
  const slack = Math.max(0, boxHeight - height);
  const verticalAlign = layer.layout.verticalAlign;
  const marginTop = verticalAlign === 'center' ? slack / 2 : verticalAlign === 'bottom' ? slack : 0;
  el.style.marginTop = `${marginTop}px`;
  el.style.transformOrigin = `50% ${boxHeight / 2 + TEXT_FRAME_PADDING_TOP - marginTop}px`;
}

export function getTextEditStyle(
  layer: ArtworkTextLayer,
  distortShift: { x: number; y: number },
  distortEditSize: { width: number; height: number } | null,
  board: { width: number; height: number },
  distortMaxHeight?: number,
  scaleTextMetrics?: ScaleTextEditMetrics | null,
): React.CSSProperties {
  const editModel = editModelOf(layer.warp.type);
  if (editModel === 'live') {
    return {
      width: 1,
      height: 1,
      minHeight: 1,
      opacity: 0,
      top: 0,
      left: 0,
      padding: 0,
      border: 'none',
    };
  }
  // Box-edited warps (distort, wave, wrap, envelope warp plugins) share the warped-box
  // typing model: fixed width, auto-expanding clamped height, overflow hidden (US-07C AC7
  // mirrors US-07B).
  const isDistort = editModel === 'box';
  const isPlain = !isDistort;
  const isScaleText = isPlain && isScaleTextBox(layer);
  const renderFontSize = isScaleText
    ? (scaleTextMetrics?.fontSize ?? layer.font.size)
    : layer.font.size;
  const baseLineHeightPx =
    (isScaleText ? scaleTextMetrics?.lineHeightPx : undefined) ??
    resolveLineHeightPx(
      layer.layout.lineHeight,
      renderFontSize,
      getAutoLineHeightPercent(layer.font.family, layer.font.weight),
    );
  const letterSpacingPx =
    letterSpacingToPx(layer.layout.letterSpacing, renderFontSize) +
    (isScaleText ? (scaleTextMetrics?.letterSpacingAdjustPx ?? 0) : 0);
  const boardMaxHeight = Math.max(
    renderFontSize,
    board.height - layer.yCoordinate - TEXT_FRAME_PADDING_BOTTOM,
  );

  // CSS adds letter spacing after every character; the canvas only between them, so
  // the DOM line is one spacing longer. Widening the box by that spacing puts DOM
  // wrapping and alignment on the canvas positions. The rotation pivot stays at the
  // centre of the unwidened box.
  const spacingAllowance = letterSpacingPx;
  const frameOffset = 64;
  const isArch = isArchWarp(layer);
  const archLineTop = isArch ? (layer.height - baseLineHeightPx) / 2 : 0;
  return {
    left: isArch
      ? layer.xCoordinate + distortShift.x + frameOffset
      : layer.xCoordinate - TEXT_FRAME_PADDING_LEFT + distortShift.x + frameOffset,
    top: isArch
      ? layer.yCoordinate + distortShift.y + frameOffset + archLineTop
      : layer.yCoordinate - TEXT_FRAME_PADDING_TOP + distortShift.y + frameOffset,
    width: Math.max(1, layer.width + spacingAllowance),
    whiteSpace: (isScaleText && !scaleTextMetrics?.wrapped) || isArch ? 'nowrap' : undefined,
    height: isArch
      ? baseLineHeightPx
      : isDistort
        ? (distortEditSize?.height ?? layer.font.size)
        : undefined,
    minHeight: renderFontSize,
    maxHeight: isDistort ? (distortMaxHeight ?? undefined) : isPlain ? boardMaxHeight : undefined,
    overflowY: isDistort ? 'hidden' : undefined,
    fontFamily: editorCssFontFamily(layer.font.family),
    fontWeight: layer.font.weight,
    fontSize: renderFontSize,
    lineHeight: `${baseLineHeightPx}px`,
    letterSpacing: `${letterSpacingPx}px`,
    textAlign: layer.layout.align === 'justify' ? 'left' : layer.layout.align,
    color: isPlain ? 'transparent' : layer.fill.color,
    WebkitTextFillColor: isPlain ? 'transparent' : undefined,
    caretColor: isPlain ? 'transparent' : undefined,
    border: isPlain ? 'none' : undefined,
    opacity: isPlain ? 1 : layer.fill.opacity / 100,
    padding: isArch
      ? 0
      : `${TEXT_FRAME_PADDING_TOP}px ${TEXT_FRAME_PADDING_RIGHT}px ${TEXT_FRAME_PADDING_BOTTOM}px ${TEXT_FRAME_PADDING_LEFT}px`,
    transform: `rotate(${layer.rotation ?? 0}deg)`,
    transformOrigin: spacingAllowance
      ? `${(TEXT_FRAME_PADDING_LEFT + layer.width + TEXT_FRAME_PADDING_RIGHT) / 2}px 50%`
      : isPlain
        ? undefined
        : 'center center',
  };
}
