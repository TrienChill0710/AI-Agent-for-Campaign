import { useCallback, useRef } from 'react';
import Konva from 'konva';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { computeAlignmentSnap, type SnapBox } from '@makeit-pod/core/shared/geometry/snap';
import type { Rect } from '@makeit-pod/core/shared/geometry/bounds';
import { MOCKUP_IMAGE_NODE_ID } from '@/components/mockup/editor/nodes/MockupImageNode';
import { useMockupEditorStore } from '@/stores/mockup';
import {
  EMPTY_GUIDES,
  EMPTY_SPACING,
  snapThresholdsForZoom,
  useSnapGuideState,
} from './useSnapGuideState';

const CANVAS_SNAP_ID = '__canvas__';

const toSnapBox = (id: string, box: Rect): SnapBox => ({
  id,
  xCoordinate: box.x,
  yCoordinate: box.y,
  width: box.width,
  height: box.height,
});

// Boxes are read from the live nodes so they match what is drawn: rotation, skew,
// flips, a bent warp surface and an auto-centred mockup image are all included.
const visualBox = (node: Konva.Node, layer: Konva.Layer): Rect =>
  node.getClientRect({ relativeTo: layer, skipShadow: true, skipStroke: true });

const unionBox = (boxes: Rect[]): Rect => {
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
};

/**
 * The box to snap for `node`: its own, or the box around every print area that is
 * dragged with it. Konva fires `dragmove` per node, so the other nodes may still sit
 * on their previous (snapped) position; their place for this pointer position is
 * rebuilt from the drag offsets Konva keeps, which makes every node of the group
 * resolve the same box and therefore the same snap. `null` while the group is not
 * fully picked up yet (Konva starts the other drags on the first move).
 */
function getDragBox(node: Konva.Node, layer: Konva.Layer, draggedTogether: string[]): Rect | null {
  const own = visualBox(node, layer);
  if (draggedTogether.length < 2 || !draggedTogether.includes(node.id())) return own;

  const offset = Konva.DD._dragElements.get(node._id)?.offset;
  if (!offset) return null;

  const scale = layer.getAbsoluteScale();
  const boxes = [own];
  for (const id of draggedTogether) {
    if (id === node.id()) continue;
    const other = layer.findOne(`#${id}`);
    if (!other) continue;
    const otherOffset = Konva.DD._dragElements.get(other._id)?.offset;
    if (!otherOffset) return null;

    const position = node.getAbsolutePosition();
    const current = other.getAbsolutePosition();
    const box = visualBox(other, layer);
    boxes.push({
      ...box,
      x: box.x + (position.x + offset.x - otherOffset.x - current.x) / scale.x,
      y: box.y + (position.y + offset.y - otherOffset.y - current.y) / scale.y,
    });
  }
  return unionBox(boxes);
}

export function useSmartGuides(canvasWidth: number, canvasHeight: number, zoom: number) {
  const { guides, spacingGuides, altKeyRef, heldRef, finishSnapTick, clearGuides } =
    useSnapGuideState();
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const computeSnap = useCallback(
    (
      node: Konva.Node,
      dragId: string,
      allPrintAreas: PrintAreaData[],
    ): { x: number; y: number } => {
      const x = node.x();
      const y = node.y();
      const layer = node.getLayer();
      const draggedTogether = useMockupEditorStore.getState().selectedPrintAreaIds;
      const box = layer && !altKeyRef.current ? getDragBox(node, layer, draggedTogether) : null;
      if (!layer || !box) {
        finishSnapTick({ x, y, guides: EMPTY_GUIDES, spacingGuides: EMPTY_SPACING });
        return { x, y };
      }

      const offsetX = box.x - x;
      const offsetY = box.y - y;

      const others: SnapBox[] = [
        toSnapBox(CANVAS_SNAP_ID, { x: 0, y: 0, width: canvasWidth, height: canvasHeight }),
      ];
      const mockupImage = layer.findOne(`#${MOCKUP_IMAGE_NODE_ID}`);
      if (mockupImage) others.push(toSnapBox(MOCKUP_IMAGE_NODE_ID, visualBox(mockupImage, layer)));
      for (const other of allPrintAreas) {
        if (other.id === dragId || !other.visible || draggedTogether.includes(other.id)) continue;
        const otherNode = layer.findOne(`#${other.id}`);
        if (otherNode) others.push(toSnapBox(other.id, visualBox(otherNode, layer)));
      }

      const result = computeAlignmentSnap({
        dragId,
        dragX: box.x,
        dragY: box.y,
        dragWidth: box.width,
        dragHeight: box.height,
        others,
        ...snapThresholdsForZoom(zoomRef.current),
        held: heldRef.current,
      });

      finishSnapTick(result);
      return { x: result.x - offsetX, y: result.y - offsetY };
    },
    [canvasWidth, canvasHeight, altKeyRef, heldRef, finishSnapTick],
  );

  return { guides, spacingGuides, computeSnap, clearGuides };
}
