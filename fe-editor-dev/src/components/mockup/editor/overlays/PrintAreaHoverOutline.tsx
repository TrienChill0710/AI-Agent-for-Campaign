'use client';

import { useEffect, useRef } from 'react';
import { Line } from 'react-konva';
import type Konva from 'konva';
import { useMockupEditorStore } from '@/stores/mockup';
import { getPrintAreaFrameLayerCorners } from '@/lib/editor/printAreaFrameLayerCorners';
import { nodeLocalPointToLayerLocal } from '@/lib/editor/nodeLocalToLayerLocal';
import { PA_HANDLE_BRAND, PA_TRANSFORM_BORDER_WIDTH } from '@/lib/editor/printAreaHandleStyles';

const PRINT_AREA_NAME_PREFIX = 'printArea_';
const EMPTY_POINTS = [0, 0, 0, 0, 0, 0, 0, 0];

function getOutlinePoints(node: Konva.Node, layer: Konva.Layer): number[] {
  if (node.getClassName() === 'Line') {
    const points = (node as Konva.Line).points();
    const out: number[] = [];
    for (let i = 0; i + 1 < points.length; i += 2) {
      const p = nodeLocalPointToLayerLocal(node, { x: points[i], y: points[i + 1] }, layer);
      out.push(p.x, p.y);
    }
    return out;
  }
  return getPrintAreaFrameLayerCorners(node, layer).flatMap((p) => [p.x, p.y]);
}

export function PrintAreaHoverOutline() {
  const lineRef = useRef<Konva.Line>(null);

  useEffect(() => {
    const line = lineRef.current;
    const layer = line?.getLayer();
    const stage = line?.getStage();
    if (!line || !layer || !stage) return;

    let hovered: Konva.Node | null = null;
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const { selectedNodeId, selectedPrintAreaIds } = useMockupEditorStore.getState();
      const node = hovered;
      const show =
        !!node &&
        !!node.getStage() &&
        !node.isDragging() &&
        node.id() !== selectedNodeId &&
        !selectedPrintAreaIds.includes(node.id());

      if (!show && !line.visible()) return;
      if (show && node) line.points(getOutlinePoints(node, layer));
      line.visible(show);
      layer.batchDraw();
    };

    const scheduleUpdate = () => {
      if (rafId == null) rafId = requestAnimationFrame(update);
    };

    const onOver = (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!e.target.name().startsWith(PRINT_AREA_NAME_PREFIX)) return;
      hovered = e.target;
      update();
    };
    const onOut = (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (e.target !== hovered) return;
      hovered = null;
      update();
    };

    stage.on('mouseover.paHover', onOver);
    stage.on('mouseout.paHover', onOut);
    stage.on('dragstart.paHover dragend.paHover', update);
    const unsubscribe = useMockupEditorStore.subscribe(scheduleUpdate);

    return () => {
      stage.off('.paHover');
      unsubscribe();
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <Line
      ref={lineRef}
      points={EMPTY_POINTS}
      closed
      visible={false}
      listening={false}
      stroke={PA_HANDLE_BRAND}
      strokeWidth={PA_TRANSFORM_BORDER_WIDTH}
      strokeScaleEnabled={false}
      lineJoin='round'
      lineCap='round'
    />
  );
}
