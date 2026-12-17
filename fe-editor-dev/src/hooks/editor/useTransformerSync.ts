import { useEffect } from 'react';
import type Konva from 'konva';
import { syncPrintAreaTransformerRotation } from '@/lib/editor/printAreaTransformEncoding';
import { useMockupEditorStore } from '@/stores/mockup';

/**
 * When a single axis is flipped (scaleX * scaleY < 0), Konva's Transformer
 * places the rotation anchor on the opposite side. We counter this by
 * setting rotateAnchorAngle to 180° so it visually stays on top.
 */
const fixRotateAnchor = (tr: Konva.Transformer, node: Konva.Node | null) => {
  if (!node) {
    tr.rotateAnchorAngle(0);
    return;
  }
  const flipped = node.scaleX() * node.scaleY() < 0;
  tr.rotateAnchorAngle(flipped ? 180 : 0);
};

export const useTransformerSync = (
  transformerRef: React.RefObject<Konva.Transformer | null>,
  stageRef: React.RefObject<Konva.Stage | null>,
  selectedId: string | null,
  isLocked?: boolean,
  /** When false (e.g. skew mode + SkewHandleOverlay), detach so clicks reach the PA Rect on main layer */
  attachToSelection = true,
  /** When selected PA transform changes from panel/undo, force Transformer to re-sync to the node */
  transformLayoutKey = '',
  multiSelectIdsOverride?: string[],
  groupRotation = 0,
) => {
  const storeSelectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const selectedPrintAreaIds = multiSelectIdsOverride ?? storeSelectedPrintAreaIds;

  useEffect(() => {
    void transformLayoutKey;
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (!attachToSelection) {
      tr.nodes([]);
      tr.rotateAnchorAngle(0);
      tr.getLayer()?.batchDraw();
      return;
    }

    // Multi-select: attach transformer to all selected nodes
    if (selectedPrintAreaIds.length > 0) {
      const nodes = selectedPrintAreaIds
        .map((id) => stage.findOne(`#${id}`))
        .filter((n): n is Konva.Node => !!n);
      tr.nodes(nodes);
      tr.rotateAnchorAngle(nodes.length > 1 ? 180 : 0);
      if (nodes.length > 1) {
        tr.rotation(groupRotation);
        tr.forceUpdate();
      }
      tr.getLayer()?.batchDraw();
      return;
    }

    // Single select
    if (!selectedId || isLocked) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const node = stage.findOne(`#${selectedId}`);
    if (node) {
      tr.nodes([node]);
      fixRotateAnchor(tr, node);
      syncPrintAreaTransformerRotation(tr, node);
      tr.getLayer()?.batchDraw();
    }
  }, [
    selectedId,
    selectedPrintAreaIds,
    stageRef,
    transformerRef,
    isLocked,
    attachToSelection,
    transformLayoutKey,
    groupRotation,
  ]);
};
