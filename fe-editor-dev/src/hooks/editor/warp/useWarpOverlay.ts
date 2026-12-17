'use client';

import type Konva from 'konva';
import { useLayoutEffect, useMemo, useState } from 'react';
import { nodeLocalPointToTargetLayerLocal } from '@/lib/editor/perspectiveKonvaSpace';
import { getWarpGridTopology } from '@makeit-pod/core/mockup/warp/gridTopology';
import { resolveWarpArms } from '@makeit-pod/core/mockup/warp/warpSurface';
import { useWarpCanvasState } from './useWarpState';
import type { WarpPoint } from '@makeit-pod/core/mockup/model/mockup';

const UP = 0;
const RIGHT = 1;
const DOWN = 2;
const LEFT = 3;

export interface WarpOverlayHandle {
  key: string;
  index: number;
  x: number;
  y: number;
  arms: Array<{ key: string; side: number; x: number; y: number }>;
}

const flatten = (points: WarpPoint[]) => points.flatMap((point) => [point.x, point.y]);

export function useWarpOverlayPresentation() {
  const { printArea, stageRef, warpAnchors, warpMeshHandles, warpSourceMeshHandles } =
    useWarpCanvasState();

  const [rect, setRect] = useState<Konva.Rect | null>(null);
  useLayoutEffect(() => {
    const found = stageRef?.current?.findOne(`#${printArea?.id ?? ''}`) as Konva.Rect | null;
    setRect(found);
  }, [printArea, stageRef]);
  const uiLayer = rect?.getLayer() ?? null;

  const topology = useMemo(
    () => getWarpGridTopology(warpSourceMeshHandles),
    [warpSourceMeshHandles],
  );

  return useMemo(() => {
    const { rows, cols } = topology;
    if (!printArea || !rect || !uiLayer || rows < 2 || cols < 2) {
      return {
        printArea,
        outline: [] as number[],
        gridLines: [] as Array<{ key: string; points: number[] }>,
        handles: [] as WarpOverlayHandle[],
      };
    }

    const toLayerPoint = (point: WarpPoint) =>
      nodeLocalPointToTargetLayerLocal(rect, point, uiLayer);
    const points = warpMeshHandles.map(toLayerPoint);
    const arms = resolveWarpArms(warpMeshHandles, warpSourceMeshHandles, warpAnchors).map(
      (pointArms) => pointArms.map(toLayerPoint),
    );
    const at = (row: number, col: number) => row * cols + col;

    const curve = (indexes: number[], outSide: number, inSide: number) =>
      indexes.flatMap((index, step) =>
        step === 0
          ? [points[index]]
          : [arms[indexes[step - 1]][outSide], arms[index][inSide], points[index]],
      );
    const rowIndexes = (row: number) => Array.from({ length: cols }, (_, col) => at(row, col));
    const colIndexes = (col: number) => Array.from({ length: rows }, (_, row) => at(row, col));

    const outline = flatten([
      ...curve(rowIndexes(0), RIGHT, LEFT),
      ...curve(colIndexes(cols - 1), DOWN, UP).slice(1),
      ...curve(rowIndexes(rows - 1).reverse(), LEFT, RIGHT).slice(1),
      ...curve(colIndexes(0).reverse(), UP, DOWN).slice(1),
    ]);

    const gridLines = [
      ...Array.from({ length: Math.max(0, rows - 2) }, (_, offset) => ({
        key: `row-${offset + 1}`,
        points: flatten(curve(rowIndexes(offset + 1), RIGHT, LEFT)),
      })),
      ...Array.from({ length: Math.max(0, cols - 2) }, (_, offset) => ({
        key: `col-${offset + 1}`,
        points: flatten(curve(colIndexes(offset + 1), DOWN, UP)),
      })),
    ];

    const handles: WarpOverlayHandle[] = points.map((point, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const hasSide = [row > 0, col < cols - 1, row < rows - 1, col > 0];

      return {
        key: `mesh-${index}`,
        index,
        x: point.x,
        y: point.y,
        arms: arms[index]
          .map((arm, side) => ({ key: `mesh-${index}-arm-${side}`, side, x: arm.x, y: arm.y }))
          .filter((arm) => hasSide[arm.side]),
      };
    });

    return { printArea, outline, gridLines, handles };
  }, [printArea, rect, topology, uiLayer, warpAnchors, warpMeshHandles, warpSourceMeshHandles]);
}
