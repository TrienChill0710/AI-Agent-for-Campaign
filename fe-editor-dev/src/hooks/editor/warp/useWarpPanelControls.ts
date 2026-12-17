'use client';

import { useMemo } from 'react';
import { normalizeWarpData } from '@makeit-pod/core/mockup/warp/normalizeWarpData';
import { createDefaultWarpData } from '@makeit-pod/core/mockup/warp/createDefaultWarpData';
import { buildWarpMeshFromSliders } from '@makeit-pod/core/mockup/warp/buildWarpMeshFromSliders';
import { useMockupEditorStore, useWarpSessionStore } from '@/stores/mockup';
import { getWarpSessionSnapshot, useSelectedWarpPrintArea } from './useWarpState';

export function useWarpPanelControls() {
  const printArea = useSelectedWarpPrintArea();
  const warpValues = useMockupEditorStore((s) => s.warpValues);
  const warpMeshHandles = useMockupEditorStore((s) => s.warpMeshHandles);
  const warpSourceMeshHandles = useMockupEditorStore((s) => s.warpSourceMeshHandles);
  const warpAnchors = useMockupEditorStore((s) => s.warpAnchors);

  const setWarpValues = (nextValues: typeof warpValues) => {
    useMockupEditorStore.setState((state) => {
      if (!printArea) return { warpValues: nextValues };

      const normalizedWarp = normalizeWarpData(printArea.width, printArea.height, {
        sliders: state.warpValues,
        meshHandles: state.warpMeshHandles,
        sourceMeshHandles: state.warpSourceMeshHandles,
        meshTriangles: state.warpMeshTriangles,
        meshEdges: state.warpMeshEdges,
        anchors: state.warpAnchors,
      });

      const currentHandles = normalizedWarp.meshHandles;
      const prevBase = buildWarpMeshFromSliders(
        printArea.width,
        printArea.height,
        state.warpValues,
        normalizedWarp.sourceMeshHandles,
      );
      const nextBase = buildWarpMeshFromSliders(
        printArea.width,
        printArea.height,
        nextValues,
        normalizedWarp.sourceMeshHandles,
      );
      const nextHandles = currentHandles.map((point, index) => ({
        x: point.x - prevBase[index].x + nextBase[index].x,
        y: point.y - prevBase[index].y + nextBase[index].y,
      }));

      return {
        warpValues: nextValues,
        warpMeshHandles: nextHandles,
      };
    });
  };

  const handleChange = (nextValues: typeof warpValues) => {
    setWarpValues(nextValues);
  };

  const commitSession = () => {
    useWarpSessionStore.getState().commit(getWarpSessionSnapshot());
  };

  const handleReset = () => {
    if (!printArea) return;
    const resetState = createDefaultWarpData(printArea.width, printArea.height);
    useMockupEditorStore.setState({
      warpValues: resetState.sliders,
      warpMeshHandles: resetState.meshHandles,
      warpSourceMeshHandles: resetState.sourceMeshHandles ?? [],
      warpMeshTriangles: resetState.meshTriangles ?? [],
      warpMeshEdges: resetState.meshEdges ?? [],
      warpAnchors: resetState.anchors,
    });
  };

  const canReset = useMemo(() => {
    if (!printArea) return false;
    const normalizedWarp = normalizeWarpData(printArea.width, printArea.height, {
      sliders: warpValues,
      meshHandles: warpMeshHandles,
      sourceMeshHandles: warpSourceMeshHandles,
      anchors: warpAnchors,
    });
    const defaultMesh = normalizedWarp.sourceMeshHandles;
    const mesh = normalizedWarp.meshHandles;

    return (
      warpValues.strength !== 0 ||
      warpValues.horizontal !== 0 ||
      warpValues.vertical !== 0 ||
      warpAnchors.length > 0 ||
      mesh.some(
        (point, index) => point.x !== defaultMesh[index].x || point.y !== defaultMesh[index].y,
      )
    );
  }, [printArea, warpAnchors, warpMeshHandles, warpSourceMeshHandles, warpValues]);

  return {
    warpValues,
    canReset,
    handleChange,
    handleReset,
    commitSession,
  };
}
