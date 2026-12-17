'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Group, Image as KonvaImage, Line, Rect, Transformer } from 'react-konva';
import type Konva from 'konva';
import { useMockupEditorStore } from '@/stores/mockup';
import { useTransformerSync } from '@/hooks/editor/useTransformerSync';
import { getRotateCcwKonvaIcon, loadRotateCcwKonvaIcon } from '@/lib/editor/loadRotateCcwKonvaIcon';
import { getPrintAreaFrameLayerCorners } from '@/lib/editor/printAreaFrameLayerCorners';
import {
  PA_CORNER_ANCHOR,
  PA_CORNER_RADIUS,
  PA_EDGE_STROKE_WIDTH,
  PA_HANDLE_BRAND,
  PA_HANDLE_FILL,
  PA_TRANSFORM_BORDER_WIDTH,
  PA_TRANSFORMER_PADDING,
  PA_ROTATE_ANCHOR_OFFSET,
} from '@/lib/editor/printAreaHandleStyles';
import {
  PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS,
  PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS,
} from '@/lib/editor/printAreaTransformerOverlayRectProps';
import { getPrintAreaResizeCursor } from '@/lib/editor/printAreaTransformerCursors';
import { findTransformerResizeAnchorAt } from '@/lib/editor/printAreaTransformerOverlayAnchors';
import {
  angleDeg,
  getSkewCenterOffset,
  midpoint,
} from '@makeit-pod/core/mockup/transform/skewFrame';
import type { PrintAreaResizeStart } from '@makeit-pod/core/mockup/transform/printAreaTransformEncoding';
import {
  applyPrintAreaResizeWithFixedSkew,
  canonicalizePrintAreaNodeTransform,
  syncPrintAreaTransformerRotation,
} from '@/lib/editor/printAreaTransformEncoding';
import {
  createPrintAreaSkewResizeDrag,
  resolvePrintAreaSkewResizeDrag,
} from '@/lib/editor/printAreaSkewResizeDrag';
import { printAreaRotaterOutwardAngleRad } from '@/lib/editor/printAreaTransformerRotater';
import { stylePrintAreaTransformerAnchor } from '@/lib/editor/stylePrintAreaTransformerAnchor';

const BORDER_LINE_EMPTY_POINTS = [0, 0, 0, 0, 0, 0, 0, 0];
const OVERLAY_SYNC_EVENTS = ['transform', 'dragmove'];
// Attr changes are tracked on top of drag/transform events: a drag handler that
// snaps the node after `dragmove` fired would otherwise leave the frame one step behind.
const OVERLAY_ATTR_EVENTS = [
  'xChange',
  'yChange',
  'widthChange',
  'heightChange',
  'rotationChange',
  'scaleXChange',
  'scaleYChange',
  'skewXChange',
  'skewYChange',
];
// Stored rotation is whole degrees; a group turned by a fraction would have each
// print area rounded around its own origin and drift against the others.
const GROUP_ROTATION_SNAPS = Array.from({ length: 360 }, (_, deg) => deg);
const GROUP_ROTATION_SNAP_TOLERANCE = 0.51;
const TRANSFORMER_ENABLED_ANCHORS = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

interface Props {
  selectedId: string | null;
  stageRef: React.RefObject<Konva.Stage | null>;
  isLocked?: boolean;
  resizeEnabled?: boolean;
  rotateEnabled?: boolean;
  hideVisuals?: boolean;
  overlayResize?: boolean;
  transformLayoutKey?: string;
  multiSelectIds?: string[];
  groupRotation?: number;
}

export const TransformerManager = ({
  selectedId,
  stageRef,
  isLocked,
  resizeEnabled = true,
  rotateEnabled = true,
  hideVisuals = false,
  overlayResize = false,
  transformLayoutKey = '',
  multiSelectIds,
  groupRotation = 0,
}: Props) => {
  const transformerRef = useRef<Konva.Transformer>(null);
  const storeSelectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const groupIds = multiSelectIds ?? storeSelectedPrintAreaIds;
  const isGroup = groupIds.length > 1;
  const overlayActive = overlayResize && groupIds.length === 0;

  const borderLineRef = useRef<Konva.Line>(null);
  // 4 corner circles
  const tlRef = useRef<Konva.Rect>(null);
  const trRef = useRef<Konva.Rect>(null);
  const blRef = useRef<Konva.Rect>(null);
  const brRef = useRef<Konva.Rect>(null);
  // 4 edge pills
  const tcRef = useRef<Konva.Rect>(null);
  const bcRef = useRef<Konva.Rect>(null);
  const mlRef = useRef<Konva.Rect>(null);
  const mrRef = useRef<Konva.Rect>(null);
  // rotater
  const rotRef = useRef<Konva.Group>(null);
  const rotIconRef = useRef<Konva.Image>(null);
  const rotDragRef = useRef<{
    cx: number;
    cy: number;
    cxScene: number;
    cyScene: number;
    prevAngle: number;
    currentRotation: number;
    onMove?: (ev: MouseEvent | TouchEvent) => void;
    onUp?: (ev: MouseEvent | TouchEvent) => void;
  } | null>(null);
  const resizeDragCleanupRef = useRef<(() => void) | null>(null);

  useTransformerSync(
    transformerRef,
    stageRef,
    selectedId,
    isLocked,
    !hideVisuals,
    transformLayoutKey,
    multiSelectIds,
    groupRotation,
  );

  useEffect(() => {
    loadRotateCcwKonvaIcon(() => {
      const img = getRotateCcwKonvaIcon();
      if (rotIconRef.current && img) {
        rotIconRef.current.image(img);
        rotIconRef.current.getLayer()?.batchDraw();
      }
    });
  }, []);

  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;

    const starts = new Map<Konva.Node, PrintAreaResizeStart & { matrixRotation: number }>();

    const onStart = () => {
      starts.clear();

      const nodes = tr.nodes();
      nodes.forEach((n) => {
        starts.set(n, {
          rotation: n.rotation(),
          matrixRotation: n.getTransform().decompose().rotation,
        });
      });
    };
    const onTransform = () => {
      const nodes = tr.nodes();

      if (nodes.length === 1) {
        const start = starts.get(nodes[0]);
        if (start) {
          applyPrintAreaResizeWithFixedSkew(nodes[0], {
            ...start,
            anchor: tr.getActiveAnchor(),
          });
        }
        return;
      }

      const rotating = tr.getActiveAnchor() === 'rotater';
      starts.forEach((start, n) => {
        const turned = rotating ? n.getTransform().decompose().rotation - start.matrixRotation : 0;
        canonicalizePrintAreaNodeTransform(n, start.rotation + turned);
      });
    };
    const onEnd = () => {
      starts.clear();
    };

    tr.on('transformstart.paEncoding', onStart);
    tr.on('transform.paEncoding', onTransform);
    tr.on('transformend.paEncoding', onEnd);
    return () => {
      tr.off('.paEncoding');
    };
  }, []);

  // Clean up window drag listeners if the component unmounts mid-rotate/resize.
  useEffect(() => {
    return () => {
      resizeDragCleanupRef.current?.();
      resizeDragCleanupRef.current = null;

      const state = rotDragRef.current;
      if (!state) return;
      if (state.onMove) {
        window.removeEventListener('mousemove', state.onMove);
        window.removeEventListener('touchmove', state.onMove);
      }
      if (state.onUp) {
        window.removeEventListener('mouseup', state.onUp, true);
        window.removeEventListener('touchend', state.onUp, true);
      }
      rotDragRef.current = null;
    };
  }, []);

  const updateOverlays = useCallback(() => {
    const line = borderLineRef.current;
    const resizeHandles = [tlRef, trRef, blRef, brRef, tcRef, bcRef, mlRef, mrRef];

    if (hideVisuals || !selectedId) {
      line?.visible(false);
      resizeHandles.forEach((r) => {
        r.current?.visible(false);
      });
      rotRef.current?.visible(false);
      line?.getLayer()?.batchDraw();
      return;
    }

    const stage = stageRef.current;
    const trNode = transformerRef.current;
    if (!stage || !trNode) return;

    if (isGroup) {
      line?.visible(false);
      resizeHandles.forEach((r) => {
        r.current?.visible(false);
      });
      // While its nodes are dragged the Transformer follows the raw pointer, not the snapped nodes.
      trNode.forceUpdate();
      const anchor = trNode.findOne('.rotater');
      const groupLayer = trNode.getLayer();
      if (rotRef.current && anchor && groupLayer) {
        const at = groupLayer
          .getAbsoluteTransform()
          .copy()
          .invert()
          .point(anchor.getAbsolutePosition());
        rotRef.current.setAttrs({
          x: at.x,
          y: at.y,
          visible: rotateEnabled && trNode.nodes().length > 1,
        });
      }
      return;
    }

    const node = stage.findOne(`#${selectedId}`) as Konva.Rect | null;
    if (!node) {
      line?.visible(false);
      resizeHandles.forEach((r) => {
        r.current?.visible(false);
      });
      rotRef.current?.visible(false);
      return;
    }

    const uiLayer = trNode.getLayer();
    if (!uiLayer) return;

    syncPrintAreaTransformerRotation(trNode, node);

    const [tl, topR, br, bl] = getPrintAreaFrameLayerCorners(node, uiLayer);
    const tc = midpoint(tl, topR);
    const bc = midpoint(bl, br);
    const ml = midpoint(tl, bl);
    const mr = midpoint(topR, br);

    const show = !isLocked;

    if (rotRef.current) {
      const perpAng = printAreaRotaterOutwardAngleRad({ tl, topR, br, bl, bc });
      rotRef.current.setAttrs({
        x: bc.x + Math.cos(perpAng) * PA_ROTATE_ANCHOR_OFFSET,
        y: bc.y + Math.sin(perpAng) * PA_ROTATE_ANCHOR_OFFSET,
        visible: show && rotateEnabled,
      });
    }

    if (!overlayActive) {
      line?.visible(false);
      resizeHandles.forEach((r) => {
        r.current?.visible(false);
      });
      node.getLayer()?.batchDraw();
      return;
    }

    if (line) {
      line.points([tl.x, tl.y, topR.x, topR.y, br.x, br.y, bl.x, bl.y]);
      line.visible(true);
    }

    tlRef.current?.setAttrs({ x: tl.x, y: tl.y, visible: show && resizeEnabled });
    trRef.current?.setAttrs({ x: topR.x, y: topR.y, visible: show && resizeEnabled });
    blRef.current?.setAttrs({ x: bl.x, y: bl.y, visible: show && resizeEnabled });
    brRef.current?.setAttrs({ x: br.x, y: br.y, visible: show && resizeEnabled });

    const horizontalAng = angleDeg(tl, topR);
    const verticalAng = angleDeg(tl, bl);

    tcRef.current?.setAttrs({
      x: tc.x,
      y: tc.y,
      rotation: horizontalAng,
      visible: show && resizeEnabled,
    });
    bcRef.current?.setAttrs({
      x: bc.x,
      y: bc.y,
      rotation: horizontalAng,
      visible: show && resizeEnabled,
    });
    mlRef.current?.setAttrs({
      x: ml.x,
      y: ml.y,
      rotation: verticalAng,
      visible: show && resizeEnabled,
    });
    mrRef.current?.setAttrs({
      x: mr.x,
      y: mr.y,
      rotation: verticalAng,
      visible: show && resizeEnabled,
    });

    node.getLayer()?.batchDraw();
  }, [
    overlayActive,
    hideVisuals,
    selectedId,
    stageRef,
    isLocked,
    resizeEnabled,
    rotateEnabled,
    isGroup,
  ]);

  useLayoutEffect(() => {
    void transformLayoutKey;
    updateOverlays();

    if (hideVisuals || !selectedId) return;
    const stage = stageRef.current;
    if (!stage) return;
    const nodes = (isGroup ? groupIds : [selectedId])
      .map((id) => stage.findOne(`#${id}`))
      .filter((n): n is Konva.Node => !!n);
    if (nodes.length === 0) return;

    const ns = `trOverlay_${selectedId}`;
    const withNamespace = (names: string[]) => names.map((name) => `${name}.${ns}`).join(' ');
    // Konva keeps the old transform cached until `setAttrs` has applied every attr,
    // so attr changes are answered once the current call stack is done.
    let attrSyncQueued = false;
    let attached = true;
    const syncAfterAttrChange = () => {
      if (attrSyncQueued) return;
      attrSyncQueued = true;
      queueMicrotask(() => {
        attrSyncQueued = false;
        if (attached) updateOverlays();
      });
    };
    const tracked: Konva.Node[] =
      isGroup && transformerRef.current ? [...nodes, transformerRef.current] : nodes;
    tracked.forEach((node) => {
      if (!isGroup) node.on(withNamespace(OVERLAY_SYNC_EVENTS), updateOverlays);
      node.on(withNamespace(OVERLAY_ATTR_EVENTS), syncAfterAttrChange);
    });
    return () => {
      attached = false;
      tracked.forEach((node) => {
        node.off(`.${ns}`);
      });
    };
  }, [hideVisuals, selectedId, stageRef, updateOverlays, transformLayoutKey, isGroup, groupIds]);

  const onAnchorEnter = useCallback(
    (anchorName: string) => (e: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = e.target.getStage();
      if (!stage) return;
      const node = selectedId ? (stage.findOne(`#${selectedId}`) as Konva.Rect | null) : null;
      const cursor = getPrintAreaResizeCursor(anchorName, node?.rotation() ?? 0);
      const content = (stage as any).content as HTMLElement | undefined;
      if (content) content.style.cursor = cursor;
    },
    [selectedId],
  );

  const clearCursor = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    const content = (stage as any).content as HTMLElement | undefined;
    if (content) content.style.cursor = '';
  }, []);

  const onRotaterMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const stage = stageRef.current;
      if (!stage || !selectedId) return;
      e.cancelBubble = true;

      if (isGroup) {
        const tr = transformerRef.current;
        const anchor = tr?.findOne('.rotater');
        if (!tr || !anchor) return;
        stage.setPointersPositions(e.evt);
        tr._handleMouseDown({ target: anchor, evt: e.evt });
        return;
      }

      const node = stage.findOne(`#${selectedId}`) as Konva.Rect | null;
      if (!node) return;

      const abs = node.getAbsoluteTransform();
      const center = abs.point({ x: node.width() / 2, y: node.height() / 2 });

      const centerOffset = getSkewCenterOffset(node.width(), node.height(), {
        scaleX: node.scaleX(),
        scaleY: node.scaleY(),
        skewX: node.skewX(),
        skewY: node.skewY(),
      });

      const rotRad0 = (node.rotation() * Math.PI) / 180;
      const cxScene =
        node.x() + centerOffset.x * Math.cos(rotRad0) - centerOffset.y * Math.sin(rotRad0);
      const cyScene =
        node.y() + centerOffset.x * Math.sin(rotRad0) + centerOffset.y * Math.cos(rotRad0);

      stage.setPointersPositions(e.evt);
      const pp = stage.getPointerPosition();
      if (!pp) return;

      const startAngle = Math.atan2(pp.y - center.y, pp.x - center.x);
      rotDragRef.current = {
        cx: center.x,
        cy: center.y,
        cxScene,
        cyScene,
        prevAngle: startAngle,
        currentRotation: node.rotation(),
      };

      node._fire('transformstart', { evt: e.evt, target: node });

      const onMove = (ev: MouseEvent | TouchEvent) => {
        const state = rotDragRef.current;
        if (!state) return;
        stage.setPointersPositions(ev);
        const pp2 = stage.getPointerPosition();
        if (!pp2) return;

        const currentAngle = Math.atan2(pp2.y - state.cy, pp2.x - state.cx);
        let deltaRad = currentAngle - state.prevAngle;
        if (deltaRad > Math.PI) deltaRad -= 2 * Math.PI;
        if (deltaRad < -Math.PI) deltaRad += 2 * Math.PI;

        state.prevAngle = currentAngle;
        state.currentRotation += deltaRad * (180 / Math.PI);

        const rotNewRad = (state.currentRotation * Math.PI) / 180;
        const { x: lCx, y: lCy } = centerOffset;
        node.x(state.cxScene - (lCx * Math.cos(rotNewRad) - lCy * Math.sin(rotNewRad)));
        node.y(state.cyScene - (lCx * Math.sin(rotNewRad) + lCy * Math.cos(rotNewRad)));
        node.rotation(state.currentRotation);
        node._fire('transform', { evt: ev, target: node });
        updateOverlays();
        node.getLayer()?.batchDraw();
      };

      const onUp = (ev: MouseEvent | TouchEvent) => {
        rotDragRef.current = null;
        node._fire('transformend', { evt: ev, target: node });
        node.getLayer()?.batchDraw();
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('mouseup', onUp, true);
        window.removeEventListener('touchend', onUp, true);
      };

      if (rotDragRef.current) {
        rotDragRef.current = { ...rotDragRef.current, onMove, onUp };
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('touchmove', onMove);
      window.addEventListener('mouseup', onUp, true);
      window.addEventListener('touchend', onUp, true);
    },
    [stageRef, selectedId, updateOverlays, isGroup],
  );

  const onAnchorDown = useCallback(
    (overlayAnchorName: string, e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const tr = transformerRef.current;
      if (!tr) return;
      e.cancelBubble = true;

      const stage = e.target.getStage() ?? stageRef.current;
      if (!stage) return;

      const node = selectedId ? (stage.findOne(`#${selectedId}`) as Konva.Node | null) : null;
      if (node) syncPrintAreaTransformerRotation(tr, node);
      tr.forceUpdate();

      const toParent = (evt: MouseEvent | TouchEvent) => {
        stage.setPointersPositions(evt);
        const pp = stage.getPointerPosition();
        const parent = node?.getParent();
        if (!pp || !parent) return null;
        return parent.getAbsoluteTransform().copy().invert().point(pp);
      };

      const pointer = node ? toParent(e.evt) : null;
      const drag =
        node && pointer ? createPrintAreaSkewResizeDrag(node, overlayAnchorName, pointer) : null;

      if (!node || !drag) {
        const aabbAnchor = findTransformerResizeAnchorAt(tr, e.target.getAbsolutePosition());
        if (!aabbAnchor) return;
        tr._handleMouseDown({ target: aabbAnchor, evt: e.evt });
        return;
      }

      node._fire('transformstart', { evt: e.evt, target: node });

      const onMove = (ev: MouseEvent | TouchEvent) => {
        const p = toParent(ev);
        if (!p) return;

        node.setAttrs(resolvePrintAreaSkewResizeDrag(drag, p));
        node._fire('transform', { evt: ev, target: node });
        updateOverlays();
        node.getLayer()?.batchDraw();
      };

      const onUp = (ev: MouseEvent | TouchEvent) => {
        resizeDragCleanupRef.current = null;
        node._fire('transformend', { evt: ev, target: node });
        tr.forceUpdate();
        node.getLayer()?.batchDraw();
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('mouseup', onUp, true);
        window.removeEventListener('touchend', onUp, true);
      };

      resizeDragCleanupRef.current = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('mouseup', onUp, true);
        window.removeEventListener('touchend', onUp, true);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('touchmove', onMove);
      window.addEventListener('mouseup', onUp, true);
      window.addEventListener('touchend', onUp, true);
    },
    [stageRef, selectedId, updateOverlays],
  );

  const anchorStyleFunc = useCallback(
    (anchor: Konva.Rect) => {
      const name = anchor.name().split(' ')[0];
      if (name === 'rotater') {
        anchor.setAttrs({
          stroke: 'transparent',
          fill: 'transparent',
          strokeWidth: 0,
          hitStrokeWidth: 0,
        });
        anchor.listening(false);
        return;
      }
      stylePrintAreaTransformerAnchor(anchor, hideVisuals || overlayActive);
    },
    [hideVisuals, overlayActive],
  );

  return (
    <>
      <Line
        ref={borderLineRef}
        points={BORDER_LINE_EMPTY_POINTS}
        closed
        visible={false}
        listening={false}
        stroke={PA_HANDLE_BRAND}
        strokeWidth={PA_TRANSFORM_BORDER_WIDTH}
        strokeScaleEnabled={false}
        lineJoin='round'
        lineCap='round'
      />

      <Rect
        ref={tcRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS}
        onMouseEnter={onAnchorEnter('top-center')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('top-center', e)}
        onTouchStart={(e) => onAnchorDown('top-center', e)}
      />
      <Rect
        ref={bcRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS}
        onMouseEnter={onAnchorEnter('bottom-center')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('bottom-center', e)}
        onTouchStart={(e) => onAnchorDown('bottom-center', e)}
      />
      <Rect
        ref={mlRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS}
        onMouseEnter={onAnchorEnter('middle-left')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('middle-left', e)}
        onTouchStart={(e) => onAnchorDown('middle-left', e)}
      />
      <Rect
        ref={mrRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_EDGE_PILL_PROPS}
        onMouseEnter={onAnchorEnter('middle-right')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('middle-right', e)}
        onTouchStart={(e) => onAnchorDown('middle-right', e)}
      />

      <Rect
        ref={tlRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS}
        onMouseEnter={onAnchorEnter('top-left')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('top-left', e)}
        onTouchStart={(e) => onAnchorDown('top-left', e)}
      />
      <Rect
        ref={trRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS}
        onMouseEnter={onAnchorEnter('top-right')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('top-right', e)}
        onTouchStart={(e) => onAnchorDown('top-right', e)}
      />
      <Rect
        ref={blRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS}
        onMouseEnter={onAnchorEnter('bottom-left')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('bottom-left', e)}
        onTouchStart={(e) => onAnchorDown('bottom-left', e)}
      />
      <Rect
        ref={brRef}
        {...PRINT_AREA_TRANSFORM_OVERLAY_CORNER_RECT_PROPS}
        onMouseEnter={onAnchorEnter('bottom-right')}
        onMouseLeave={clearCursor}
        onMouseDown={(e) => onAnchorDown('bottom-right', e)}
        onTouchStart={(e) => onAnchorDown('bottom-right', e)}
      />

      <Group
        ref={rotRef}
        visible={false}
        onMouseEnter={onAnchorEnter('rotater')}
        onMouseLeave={clearCursor}
        onMouseDown={onRotaterMouseDown}
        onTouchStart={onRotaterMouseDown}
      >
        <Rect
          x={-12}
          y={-12}
          width={24}
          height={24}
          cornerRadius={8}
          fill='#F4F4F5'
          shadowColor='rgba(0,0,0,0.1)'
          shadowBlur={4}
          shadowOffsetX={0}
          shadowOffsetY={1}
          shadowEnabled
          strokeScaleEnabled={false}
          hitStrokeWidth={8}
        />
        <KonvaImage
          ref={rotIconRef}
          x={-8}
          y={-8}
          width={16}
          height={16}
          image={getRotateCcwKonvaIcon() ?? undefined}
          listening={false}
        />
      </Group>

      <Transformer
        ref={transformerRef}
        listening={!hideVisuals}
        borderEnabled={!overlayActive && !hideVisuals}
        resizeEnabled={resizeEnabled}
        rotateEnabled={rotateEnabled}
        rotateAnchorOffset={PA_ROTATE_ANCHOR_OFFSET}
        rotateLineVisible={false}
        rotationSnaps={GROUP_ROTATION_SNAPS}
        rotationSnapTolerance={GROUP_ROTATION_SNAP_TOLERANCE}
        flipEnabled
        useSingleNodeRotation={false}
        enabledAnchors={TRANSFORMER_ENABLED_ANCHORS}
        boundBoxFunc={(oldBox, newBox) => {
          if (Math.abs(newBox.width) < 1 || Math.abs(newBox.height) < 1) return oldBox;
          return newBox;
        }}
        anchorSize={PA_CORNER_ANCHOR}
        anchorCornerRadius={PA_CORNER_RADIUS}
        anchorStroke={PA_HANDLE_BRAND}
        anchorFill={PA_HANDLE_FILL}
        anchorStrokeWidth={PA_EDGE_STROKE_WIDTH}
        anchorStyleFunc={anchorStyleFunc}
        borderStroke={PA_HANDLE_BRAND}
        borderStrokeWidth={PA_TRANSFORM_BORDER_WIDTH}
        padding={PA_TRANSFORMER_PADDING}
      />
    </>
  );
};
