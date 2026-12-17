'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  layerLocalPointToNodeLocal,
  nodeLocalPointToTargetLayerLocal,
} from '@/lib/editor/perspectiveKonvaSpace';
import { insertWarpGridGuides } from '@makeit-pod/core/mockup/warp/insertWarpGridGuides';
import { removeWarpGridGuides } from '@makeit-pod/core/mockup/warp/removeWarpGridGuides';
import { approximateWarpSlidersFromMesh } from '@makeit-pod/core/mockup/warp/approximateWarpSlidersFromMesh';
import { resolveWarpArms, warpAnchorId } from '@makeit-pod/core/mockup/warp/warpSurface';
import { useMockupEditorStore, useWarpSessionStore } from '@/stores/mockup';
import type {
  WarpAnchor,
  WarpEdge,
  WarpPoint,
  WarpTriangle,
} from '@makeit-pod/core/mockup/model/mockup';
import { shiftWarpGeometry } from '@/lib/editor/warp/warpBounds';
import { getWarpSessionSnapshot, useWarpCanvasState } from './useWarpState';
import { clearWarpDragPreview, setWarpDragPreview } from './useWarpDragPreview';

type PersistWarpPatch = Partial<{
  warpMeshHandles: WarpPoint[];
  warpSourceMeshHandles: WarpPoint[];
  warpMeshTriangles: WarpTriangle[];
  warpMeshEdges: WarpEdge[];
  warpAnchors: WarpAnchor[];
  warpValues: ReturnType<typeof useMockupEditorStore.getState>['warpValues'];
}>;

import '@/lib/e2e/e2eGlobals';

export function useWarpCanvasActions() {
  const updateMeshHandleRef = useRef<
    (index: number, layerPoint: WarpPoint, persist?: boolean) => void
  >(() => {});
  const { printArea, stageRef, warpAnchors, warpMeshHandles, warpSourceMeshHandles } =
    useWarpCanvasState();

  useEffect(() => clearWarpDragPreview, []);

  const getContext = useCallback(() => {
    if (!printArea) return null;
    const rect = stageRef?.current?.findOne(`#${printArea.id}`);
    const uiLayer = rect?.getLayer();
    if (!rect || !uiLayer) return null;
    return { printArea, rect, uiLayer };
  }, [printArea, stageRef]);

  const commitSession = useCallback(
    () => useWarpSessionStore.getState().commit(getWarpSessionSnapshot()),
    [],
  );

  const persistWarpPatch = useCallback((patch: PersistWarpPatch) => {
    useMockupEditorStore.setState(patch);
    clearWarpDragPreview();
    useWarpSessionStore.getState().commit(getWarpSessionSnapshot());
  }, []);

  const updateMeshHandle = useCallback(
    (index: number, layerPoint: WarpPoint, persist = false) => {
      const ctx = getContext();
      const previousHandle = warpMeshHandles[index];
      if (!ctx || !previousHandle) return;

      const local = layerLocalPointToNodeLocal(ctx.rect, ctx.uiLayer, layerPoint);
      const dx = local.x - previousHandle.x;
      const dy = local.y - previousHandle.y;
      const anchorId = warpAnchorId(index);
      const nextHandles = warpMeshHandles.map((point, pointIndex) =>
        pointIndex === index ? local : point,
      );
      const nextAnchors = warpAnchors.map((anchor) =>
        anchor.id === anchorId
          ? {
              ...anchor,
              x: local.x,
              y: local.y,
              handles: anchor.handles.map((handle) => ({
                x: handle.x + dx,
                y: handle.y + dy,
              })) as WarpAnchor['handles'],
            }
          : anchor,
      );

      setWarpDragPreview({ warpMeshHandles: nextHandles, warpAnchors: nextAnchors });
      if (!persist) return;

      persistWarpPatch({
        warpAnchors: nextAnchors,
        warpMeshHandles: nextHandles,
        warpValues: approximateWarpSlidersFromMesh(
          ctx.printArea.width,
          ctx.printArea.height,
          nextHandles,
          warpSourceMeshHandles,
        ),
      });
    },
    [getContext, persistWarpPatch, warpAnchors, warpMeshHandles, warpSourceMeshHandles],
  );

  updateMeshHandleRef.current = updateMeshHandle;

  const updateArm = useCallback(
    (index: number, side: number, layerPoint: WarpPoint, persist = false) => {
      const ctx = getContext();
      const point = warpMeshHandles[index];
      if (!ctx || !point) return;

      const local = layerLocalPointToNodeLocal(ctx.rect, ctx.uiLayer, layerPoint);
      const anchorId = warpAnchorId(index);
      const arms = resolveWarpArms(warpMeshHandles, warpSourceMeshHandles, warpAnchors)[index];
      const nextAnchor: WarpAnchor = {
        id: anchorId,
        x: point.x,
        y: point.y,
        handles: arms.map((arm, armSide) =>
          armSide === side ? local : { ...arm },
        ) as WarpAnchor['handles'],
      };
      const nextAnchors = warpAnchors.some((anchor) => anchor.id === anchorId)
        ? warpAnchors.map((anchor) => (anchor.id === anchorId ? nextAnchor : anchor))
        : [...warpAnchors, nextAnchor];

      setWarpDragPreview({ warpAnchors: nextAnchors });
      if (persist) persistWarpPatch({ warpAnchors: nextAnchors });
    },
    [getContext, persistWarpPatch, warpAnchors, warpMeshHandles, warpSourceMeshHandles],
  );

  const persistGrid = (
    next: NonNullable<ReturnType<typeof removeWarpGridGuides>>,
    width: number,
    height: number,
  ) =>
    persistWarpPatch({
      warpMeshHandles: next.meshHandles,
      warpSourceMeshHandles: next.sourceMeshHandles,
      warpMeshTriangles: next.meshTriangles,
      warpMeshEdges: next.meshEdges,
      warpAnchors: next.anchors,
      warpValues: approximateWarpSlidersFromMesh(
        width,
        height,
        next.meshHandles,
        next.sourceMeshHandles,
      ),
    });

  const addMeshKnotAtLayerPoint = (layerPoint: WarpPoint) => {
    const ctx = getContext();
    if (!ctx) return null;

    const local = layerLocalPointToNodeLocal(ctx.rect, ctx.uiLayer, layerPoint);
    const next = insertWarpGridGuides(warpSourceMeshHandles, warpMeshHandles, warpAnchors, local);
    if (!next) return null;

    persistGrid(next, ctx.printArea.width, ctx.printArea.height);
    return { index: next.insertedIndex, count: next.meshHandles.length };
  };

  const removeMeshKnot = (index: number) => {
    const ctx = getContext();
    if (!ctx) return false;

    const next = removeWarpGridGuides(warpSourceMeshHandles, warpMeshHandles, warpAnchors, index);
    if (!next) return false;

    persistGrid(next, ctx.printArea.width, ctx.printArea.height);
    return true;
  };

  const translateWarp = (layerDelta: WarpPoint, persist = false) => {
    const ctx = getContext();
    if (!ctx) return;

    const origin = layerLocalPointToNodeLocal(ctx.rect, ctx.uiLayer, { x: 0, y: 0 });
    const moved = layerLocalPointToNodeLocal(ctx.rect, ctx.uiLayer, layerDelta);
    const delta = { x: moved.x - origin.x, y: moved.y - origin.y };
    const { meshHandles: nextHandles, anchors: nextAnchors } = shiftWarpGeometry(
      { meshHandles: warpMeshHandles, anchors: warpAnchors },
      delta,
    );

    setWarpDragPreview({ warpMeshHandles: nextHandles, warpAnchors: nextAnchors });
    if (!persist) return;

    persistWarpPatch({
      warpAnchors: nextAnchors,
      warpMeshHandles: nextHandles,
      warpValues: approximateWarpSlidersFromMesh(
        ctx.printArea.width,
        ctx.printArea.height,
        nextHandles,
        warpSourceMeshHandles,
      ),
    });
  };

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;

    window.__MAKEIT_E2E_WARP_ACTIONS__ = {
      moveMeshHandle: (index: number, x: number, y: number) => {
        const ctx = getContext();
        if (!ctx) return;
        updateMeshHandleRef.current(
          index,
          nodeLocalPointToTargetLayerLocal(ctx.rect, { x, y }, ctx.uiLayer),
          true,
        );
      },
    };

    return () => {
      delete window.__MAKEIT_E2E_WARP_ACTIONS__;
    };
  }, [getContext]);

  return {
    commitSession,
    updateMeshHandle,
    updateArm,
    addMeshKnotAtLayerPoint,
    removeMeshKnot,
    translateWarp,
  };
}
