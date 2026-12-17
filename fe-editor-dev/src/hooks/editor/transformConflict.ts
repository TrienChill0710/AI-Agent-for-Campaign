import type Konva from 'konva';
import { normalizeWarpData } from '@makeit-pod/core/mockup/warp/normalizeWarpData';
import { createDefaultWarpData } from '@makeit-pod/core/mockup/warp/createDefaultWarpData';
import { useMockupEditorStore } from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

export type TransformTool = 'skew' | 'perspective' | 'warp';

const TRANSFORM_TOOL_LABELS: Record<TransformTool, string> = {
  skew: 'Skew',
  perspective: 'Perspective',
  warp: 'Warp',
};

const hasNonZeroPerspectiveCornerDelta = (printArea: PrintAreaData): boolean =>
  (printArea.perspective?.cornerDelta ?? []).some((corner) => corner.x !== 0 || corner.y !== 0);

export const clearSkew = (printArea: PrintAreaData): PrintAreaData => {
  return {
    ...printArea,
    skewX: 0,
    skewY: 0,
    skewPresetRotate: 0,
    skewPresetScaleY: 1,
    skewPresetIndex: null,
  };
};

export const clearPerspective = (printArea: PrintAreaData): PrintAreaData => {
  return {
    ...printArea,
    perspective: { xRotate: 0, yRotate: 0, zRotate: 0, fov: 0 },
  };
};

export const clearWarpConflicts = (printArea: PrintAreaData): PrintAreaData => {
  return clearPerspective(clearSkew(printArea));
};

export const clearLiveKonvaSkew = (printAreaId: string, printArea?: PrintAreaData) => {
  const node = useMockupEditorStore
    .getState()
    .stageRef?.current?.findOne(`#${printAreaId}`) as Konva.Rect | null;

  if (!node) return;

  const presetRotate = printArea?.skewPresetRotate ?? 0;
  const presetScaleY = printArea?.skewPresetScaleY ?? 1;

  if (presetRotate !== 0) {
    node.rotation(node.rotation() - presetRotate);
  }

  if (presetScaleY !== 1) {
    node.scaleY(node.scaleY() / presetScaleY);
  }

  node.skewX(0);
  node.skewY(0);
  node.getLayer()?.batchDraw();
};

export const cloneWarpData = (printArea: PrintAreaData) => {
  const warpData = normalizeWarpData(
    printArea.width,
    printArea.height,
    printArea.warp ?? createDefaultWarpData(printArea.width, printArea.height),
  );

  return {
    sliders: { ...warpData.sliders },
    meshHandles: warpData.meshHandles.map((point) => ({ ...point })),
    sourceMeshHandles: warpData.sourceMeshHandles.map((point) => ({ ...point })),
    meshTriangles: warpData.meshTriangles.map((triangle) => [...triangle] as typeof triangle),
    meshEdges: warpData.meshEdges.map((edge) => [...edge] as typeof edge),
    anchors: warpData.anchors.map((anchor) => ({
      ...anchor,
      handles: anchor.handles.map((handle) => ({ ...handle })) as typeof anchor.handles,
    })),
  };
};

export const hasAppliedSkew = (printArea?: PrintAreaData): boolean => {
  if (!printArea) return false;
  return (
    printArea.skewX !== 0 ||
    printArea.skewY !== 0 ||
    (printArea.skewPresetRotate ?? 0) !== 0 ||
    (printArea.skewPresetScaleY ?? 1) !== 1 ||
    printArea.skewPresetIndex != null
  );
};

export const hasAppliedPerspective = (printArea?: PrintAreaData): boolean => {
  if (!printArea?.perspective) return false;

  return (
    printArea.perspective.xRotate !== 0 ||
    printArea.perspective.yRotate !== 0 ||
    printArea.perspective.zRotate !== 0 ||
    printArea.perspective.fov !== 0 ||
    hasNonZeroPerspectiveCornerDelta(printArea)
  );
};

export const hasAppliedWarp = (printArea?: PrintAreaData): boolean => {
  if (!printArea?.warp) return false;

  const normalizedWarp = normalizeWarpData(printArea.width, printArea.height, printArea.warp);
  const defaultWarp = normalizeWarpData(
    printArea.width,
    printArea.height,
    createDefaultWarpData(printArea.width, printArea.height),
  );

  return JSON.stringify(normalizedWarp) !== JSON.stringify(defaultWarp);
};

interface CheckTransformConflictParams {
  targetTool: TransformTool;
  printArea?: PrintAreaData;
}

export interface TransformConflictCheckResult {
  hasConflict: boolean;
  conflictingTool: TransformTool | null;
}

export const checkTransformConflict = ({
  targetTool,
  printArea,
}: CheckTransformConflictParams): TransformConflictCheckResult => {
  const appliedTools: TransformTool[] = [];

  if (hasAppliedSkew(printArea)) {
    appliedTools.push('skew');
  }

  if (hasAppliedPerspective(printArea)) {
    appliedTools.push('perspective');
  }

  if (hasAppliedWarp(printArea)) {
    appliedTools.push('warp');
  }

  const conflictingTool = appliedTools.find((tool) => tool !== targetTool) ?? null;

  return {
    hasConflict: conflictingTool !== null,
    conflictingTool,
  };
};

export const getTransformToolLabel = (tool: TransformTool): string => TRANSFORM_TOOL_LABELS[tool];
