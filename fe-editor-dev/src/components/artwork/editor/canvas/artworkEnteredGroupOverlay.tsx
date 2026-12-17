'use client';

import type React from 'react';
import { Group } from 'react-konva';
import {
  ArtworkObjectRotatedFrame,
  renderArtworkObjectChild,
} from '@/components/artwork/editor/layers/object/ArtworkObjectCanvasItem';
import {
  type ArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkGroupEditContext } from '@/hooks/artwork/editor/useArtworkGroupEditContext';
import { sumAncestorRotation } from '@makeit-pod/core/artwork/engines/scene/worldTransform';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { renderLayer } from '@/components/artwork/editor/canvas/artworkLayerRenderers';
import type { CanvasCtx } from '@/components/artwork/editor/canvas/artworkCanvasStageTypes';
import { getMaskClipFuncFromLayer, getMaskClipOutline } from '@/lib/artwork/maskClipPath';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import { MaskContentClipContext } from '@/components/artwork/editor/layers/shared/MaskContentClipContext';

// Fail-safe khi mask raster chưa sẵn sàng (getMaskClipOutline trả null): outline
// rỗng → clipFunc không vẽ path → nội dung không bị cắt nhầm.
const EMPTY_CLIP_OUTLINE: Point[] = [];

export function wrapEnteredFrame(
  obj: SelectableArtworkLayer,
  inner: React.ReactNode,
): React.ReactNode {
  return (
    <Group
      key={`entered-${obj.id}`}
      id={`entered-${obj.id}`}
      x={obj.xCoordinate}
      y={obj.yCoordinate}
    >
      <ArtworkObjectRotatedFrame width={obj.width} height={obj.height} rotation={obj.rotation}>
        <Group opacity={(obj.opacity ?? 100) / 100}>{inner}</Group>
      </ArtworkObjectRotatedFrame>
    </Group>
  );
}

type RenderLayerFn = typeof renderLayer;

export function buildEnteredLevel(
  l: ArtworkLayoutItem,
  ancestors: ArtworkGroupEditContext['ancestors'],
  rot: number,
  i: number,
  ctx: CanvasCtx,
  snapDragMoveFactory: Parameters<RenderLayerFn>[4],
  createDragHandlers: Parameters<RenderLayerFn>[5],
): React.ReactNode {
  const obj = ancestors[i];
  // Tách ra biến boolean trước khi branch: `isLayerMaskGroup` có predicate
  // `x is ArtworkObjectLayer` — nếu dùng trực tiếp làm điều kiện, TS thu hẹp
  // nhánh FALSE thành `never` (input đã là ArtworkObjectLayer).
  const isMask = isLayerMaskGroup(obj);
  if (i === ancestors.length - 1) {
    // US-12H: entered group là mask → children phải bị CLIP theo alpha của mask
    // base (không hiện "text full" khi đang edit/drag), đồng thời bỏ mask base
    // ra khỏi overlay (base không còn hiển thị trên canvas).
    const layers = isMask
      ? obj.layers.filter((c) => c !== getMaskBaseLayer(obj))
      : (obj as ArtworkObjectLayer).layers;
    if (isMask) {
      const maskClip = getMaskClipFuncFromLayer(obj);
      // US-12H: child đang được CHỌN render qua `renderLayer` với ctx đầy đủ
      // (isSelected=true → CanvasItem tự vẽ selection frame), bọc trong
      // MaskContentClipContext để ArtworkLayerFrame cắt CONTENT theo mask path —
      // còn chrome (selection frame) nằm ở outer group của frame nên KHÔNG bị clip.
      const maskContentClip = getMaskClipOutline(obj);
      const selectedId = ctx.optimisticSelectedLayerId ?? ctx.selectedLayerIds[0];
      const selectedChild =
        selectedId != null
          ? (layers.find((c) => String(c.id) === String(selectedId)) ?? null)
          : null;
      // Trong clip: các child KHÔNG được chọn (không cần chrome).
      const clippedChildren = layers.filter(
        (c) => !selectedChild || String(c.id) !== String(selectedChild.id),
      );
      const clipped = clippedChildren.map((c) =>
        renderLayer(l, c, rot, ctx, snapDragMoveFactory, createDragHandlers),
      );
      return (
        <>
          {maskClip ? <Group clipFunc={maskClip}>{clipped}</Group> : clipped}
          {selectedChild ? (
            <MaskContentClipContext.Provider
              value={{
                outline: maskContentClip ?? EMPTY_CLIP_OUTLINE,
                x: obj.xCoordinate,
                y: obj.yCoordinate,
                rotation: obj.rotation,
                width: obj.width,
                height: obj.height,
              }}
            >
              {renderLayer(l, selectedChild, rot, ctx, snapDragMoveFactory, createDragHandlers)}
            </MaskContentClipContext.Provider>
          ) : null}
        </>
      );
    }
    const children = layers.map((c) =>
      renderLayer(l, c, rot, ctx, snapDragMoveFactory, createDragHandlers),
    );
    return children;
  }
  const next = ancestors[i + 1];
  return obj.layers.map((c) =>
    c.id === next.id
      ? wrapEnteredFrame(
          next,
          buildEnteredLevel(l, ancestors, rot, i + 1, ctx, snapDragMoveFactory, createDragHandlers),
        )
      : renderArtworkObjectChild(l.id, c, null, ctx.zoom),
  );
}

export function renderEnteredGroupOverlay(
  l: ArtworkLayoutItem,
  ctx: CanvasCtx,
  snapDragMoveFactory: Parameters<RenderLayerFn>[4],
  createDragHandlers: Parameters<RenderLayerFn>[5],
): React.ReactNode {
  const g = ctx.groupEditContext;
  if (!g.isChildSelection || g.enteredGroupLayoutId !== l.id || g.ancestors.length === 0)
    return null;
  const rot = sumAncestorRotation(g.ancestors);
  return wrapEnteredFrame(
    g.ancestors[0],
    buildEnteredLevel(l, g.ancestors, rot, 0, ctx, snapDragMoveFactory, createDragHandlers),
  );
}
