'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import { useMockupWorkspaceStore } from '@/stores/mockup';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { normalizeRotationDeg } from '@makeit-pod/core/shared/geometry/normalizeRotationDeg';
import {
  getPrintAreaSizeFromSkewFrameSize,
  getSkewFactorsFromPrintArea,
} from '@makeit-pod/core/mockup/transform/skewFrame';
import { effectiveSkewRotation } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import {
  getFrameSizeForPanelSize,
  getPrintAreaPanelFrameSize,
  getPrintAreaPivotOffset,
  getStoredWarpBounds,
  getStoredWarpLayerBox,
} from '@/lib/editor/warp/warpBounds';
import { scaleWarpDataToSize } from '@makeit-pod/core/mockup/warp/scaleWarpDataToSize';
import type { PrintAreaData, PrintAreaTransform } from '@makeit-pod/core/mockup/model/mockup';

interface UseKonvaPropertySyncProps {
  /** Logical canvas width — used for alignment calculations */
  canvasWidth: number;
  /** Logical canvas height — used for alignment calculations */
  canvasHeight: number;
}

interface UseKonvaPropertySyncReturn {
  /**
   * Call this before programmatically writing `printAreaTransform` (e.g. after
   * a canvas-side transform) so that the transform effect doesn't echo the
   * value back into `allPrintAreas` a second time.
   */
  skipNextTransformSync: () => void;
}

/**
 * Bridges PrintAreaPropertiesPanel store signals → allPrintAreas mutations for Konva.
 *
 * Handles:
 *   - Selection change  → populate printAreaTransform from selected PA
 *   - printAreaTransform → update selected PA (width, height, rotation, opacity, blendingMode)
 *   - alignmentAction   → update selected PA (left, top)
 *   - flipAction         → update selected PA (scaleX, scaleY)
 *   - rotate90Action     → update selected PA (rotation) + sync printAreaTransform
 *
 * All action effects use timestamp/counter deduplication to prevent re-firing
 * when other state changes cause re-renders. `printAreas` is never included in
 * effect dependency arrays — PA data is read imperatively when needed.
 */
export const useKonvaPropertySync = ({
  canvasWidth,
  canvasHeight,
}: UseKonvaPropertySyncProps): UseKonvaPropertySyncReturn => {
  const printAreaTransform = useMockupEditorStore((s) => s.printAreaTransform);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const alignmentAction = useMockupEditorStore((s) => s.alignmentAction);
  const flipAction = useMockupEditorStore((s) => s.flipAction);
  const rotate90Action = useMockupEditorStore((s) => s.rotate90Action);
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const activeMockupId = useMockupWorkspaceStore((s) => s.activeMockupId) ?? DEFAULT_MOCKUP_KEY;

  const prevTransformRef = useRef<PrintAreaTransform>(printAreaTransform);
  const prevSelectedIdRef = useRef<string | null>(null);
  const lastAlignTsRef = useRef(0);
  const lastFlipTsRef = useRef(0);
  const lastRotate90Ref = useRef(0);
  const skipNextSyncRef = useRef(false);

  const skipNextTransformSync = useCallback(() => {
    skipNextSyncRef.current = true;
  }, []);

  // ---- 0. Selection change → populate printAreaTransform from PA ----
  useEffect(() => {
    if (selectedPrintAreaId === prevSelectedIdRef.current) return;
    prevSelectedIdRef.current = selectedPrintAreaId;
    if (!selectedPrintAreaId) return;

    // Read PA data imperatively — avoids printAreas in deps
    const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
    const state = useMockupEditorStore.getState();
    const pas = state.allPrintAreas[activeId] ?? [];
    const pa = pas.find((p) => p.id === selectedPrintAreaId);
    if (!pa) return;

    // Flag: the next printAreaTransform change is ours, not a user edit
    skipNextSyncRef.current = true;

    const frame = getPrintAreaPanelFrameSize(pa);

    useMockupEditorStore.setState({
      printAreaTransform: {
        width: frame.width,
        height: frame.height,
        rotation: normalizeRotationDeg(pa.rotation),
        lockAspectRatio: state.printAreaTransform.lockAspectRatio,
        opacity: pa.opacity,
        blendingMode: pa.blendingMode,
      },
    });
  }, [selectedPrintAreaId]);

  const selectedPaGeometryKey = useMockupEditorStore((s) => {
    if (!selectedPrintAreaId) return '';
    const pa = (s.allPrintAreas[activeMockupId] ?? []).find((p) => p.id === selectedPrintAreaId);
    if (!pa) return '';
    const frame = getPrintAreaPanelFrameSize(pa);
    return [
      pa.width,
      pa.height,
      pa.scaleX,
      pa.scaleY,
      pa.skewX,
      pa.skewY,
      pa.skewPresetScaleY ?? 1,
      frame.width,
      frame.height,
    ].join('|');
  });

  useEffect(() => {
    if (!selectedPrintAreaId || !selectedPaGeometryKey) return;

    const state = useMockupEditorStore.getState();
    const pa = (state.allPrintAreas[activeMockupId] ?? []).find(
      (p) => p.id === selectedPrintAreaId,
    );
    if (!pa) return;

    const frame = getPrintAreaPanelFrameSize(pa);
    const cur = state.printAreaTransform;
    if (cur.width === frame.width && cur.height === frame.height) return;

    skipNextSyncRef.current = true;
    useMockupEditorStore.setState({
      printAreaTransform: { ...cur, width: frame.width, height: frame.height },
    });
  }, [selectedPaGeometryKey, selectedPrintAreaId, activeMockupId]);

  // ---- 1. printAreaTransform → PA data (size, rotation, opacity, blendingMode) ----
  useEffect(() => {
    // If flagged, consume the flag and skip
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      prevTransformRef.current = printAreaTransform;
      return;
    }

    if (!selectedPrintAreaId) {
      prevTransformRef.current = printAreaTransform;
      return;
    }

    const prev = prevTransformRef.current;
    const cur = printAreaTransform;
    prevTransformRef.current = cur;

    const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
    const pas = useMockupEditorStore.getState().allPrintAreas[activeId] ?? [];
    const selectedPa = pas.find((p) => p.id === selectedPrintAreaId);

    // Build patch only for changed fields
    const patch: Record<string, unknown> = {};

    if (prev.width !== cur.width || prev.height !== cur.height) {
      if (selectedPa && getStoredWarpBounds(selectedPa)) {
        const size = getFrameSizeForPanelSize(
          selectedPa,
          cur.width,
          cur.height,
          PRINT_AREA_MIN_SIZE,
        );
        patch.width = size.width;
        patch.height = size.height;
      } else {
        const size = selectedPa
          ? getPrintAreaSizeFromSkewFrameSize(
              cur.width,
              cur.height,
              selectedPa.width,
              selectedPa.height,
              getSkewFactorsFromPrintArea(selectedPa),
            )
          : { width: cur.width, height: cur.height };
        patch.width = Math.max(PRINT_AREA_MIN_SIZE, size.width);
        patch.height = Math.max(PRINT_AREA_MIN_SIZE, size.height);
      }
    }

    if (prev.rotation !== cur.rotation) patch.rotation = normalizeRotationDeg(cur.rotation);
    if (prev.opacity !== cur.opacity) patch.opacity = cur.opacity;
    if (prev.blendingMode !== cur.blendingMode) patch.blendingMode = cur.blendingMode;

    if (Object.keys(patch).length === 0) return;

    // If rotation changed, adjust left/top so the PA rotates around its
    // visual center (not the Konva origin at top-left).
    if ('rotation' in patch) {
      const pa = selectedPa;
      if (pa) {
        const oldRad = (normalizeRotationDeg(pa.rotation) * Math.PI) / 180;
        const newRad = ((patch.rotation as number) * Math.PI) / 180;
        const w = 'width' in patch ? (patch.width as number) : pa.width;
        const h = 'height' in patch ? (patch.height as number) : pa.height;
        const { x: lCx, y: lCy } = getPrintAreaPivotOffset(pa, undefined, w, h);

        patch.left =
          pa.left +
          (Math.cos(oldRad) - Math.cos(newRad)) * lCx -
          (Math.sin(oldRad) - Math.sin(newRad)) * lCy;
        patch.top =
          pa.top +
          (Math.sin(oldRad) - Math.sin(newRad)) * lCx +
          (Math.cos(oldRad) - Math.cos(newRad)) * lCy;
      }
    }

    const id = selectedPrintAreaId;
    setPrintAreas((arr) =>
      arr.map((pa) => {
        if (pa.id !== id) return pa;

        // A persisted warp mesh lives in the print area's local coordinate
        // space. When width/height change, the warp geometry must be scaled
        // by the same ratio or the warped artwork loses its scale/position
        // inside the new frame (mirrors usePrintAreaInteractions
        // handleTransformEnd).
        const next: PrintAreaData = { ...pa, ...patch };
        if (pa.warp && (patch.width !== undefined || patch.height !== undefined)) {
          const nextWidth = (patch.width as number) ?? pa.width;
          const nextHeight = (patch.height as number) ?? pa.height;
          if (nextWidth !== pa.width || nextHeight !== pa.height) {
            next.warp = scaleWarpDataToSize(pa.warp, nextWidth, nextHeight, pa.width, pa.height);
          }
        }
        return next;
      }),
    );
  }, [printAreaTransform, selectedPrintAreaId, setPrintAreas]);

  // ---- 2. alignmentAction → PA data (left/top) ----
  // Deduplicated by timestamp — will NOT re-fire when printAreas changes.
  useEffect(() => {
    if (!alignmentAction.type || alignmentAction.timestamp <= 0) return;
    if (alignmentAction.timestamp === lastAlignTsRef.current) return;
    lastAlignTsRef.current = alignmentAction.timestamp;
    if (!selectedPrintAreaId) return;

    const id = selectedPrintAreaId;
    setPrintAreas((arr) =>
      arr.map((pa) => {
        if (pa.id !== id) return pa;

        const box = getStoredWarpLayerBox(pa) ?? {
          x: pa.left,
          y: pa.top,
          width: pa.width,
          height: pa.height,
        };
        let { left, top } = pa;
        switch (alignmentAction.type) {
          case 'left':
            left -= box.x;
            break;
          case 'center-h':
            left += (canvasWidth - box.width) / 2 - box.x;
            break;
          case 'right':
            left += canvasWidth - box.width - box.x;
            break;
          case 'top':
            top -= box.y;
            break;
          case 'center-v':
            top += (canvasHeight - box.height) / 2 - box.y;
            break;
          case 'bottom':
            top += canvasHeight - box.height - box.y;
            break;
        }

        return { ...pa, left, top };
      }),
    );
  }, [alignmentAction, selectedPrintAreaId, setPrintAreas, canvasWidth, canvasHeight]);

  // ---- 3. flipAction → PA data (world-space flip) ----
  // Deduplicated by timestamp.
  // World-space flip: negates scaleX (or scaleY) AND negates the rotation
  // so that "flip horizontal" always mirrors left-right ON SCREEN regardless
  // of the current rotation angle. Position is adjusted to keep the visual
  // center in place.
  useEffect(() => {
    if (!flipAction.type || flipAction.timestamp <= 0) return;
    if (flipAction.timestamp === lastFlipTsRef.current) return;
    lastFlipTsRef.current = flipAction.timestamp;
    if (!selectedPrintAreaId) return;

    // Since flip changes rotation, skip the transform → PA echo
    skipNextSyncRef.current = true;
    const id = selectedPrintAreaId;
    let computedRotation = 0;

    setPrintAreas((arr) =>
      arr.map((pa) => {
        if (pa.id !== id) return pa;

        const presetRotate = pa.skewPresetRotate ?? 0;
        const oldRotation = effectiveSkewRotation(pa);
        const newRotationRaw = ((-oldRotation % 360) + 360) % 360;
        computedRotation = normalizeRotationDeg(newRotationRaw);

        const oldRad = (normalizeRotationDeg(oldRotation) * Math.PI) / 180;
        const newRad = (computedRotation * Math.PI) / 180;

        const factors = getSkewFactorsFromPrintArea(pa);
        const isHorizontal = flipAction.type === 'horizontal';
        const nextFactors = {
          ...factors,
          scaleX: isHorizontal ? factors.scaleX * -1 : factors.scaleX,
          scaleY: isHorizontal ? factors.scaleY : factors.scaleY * -1,
          skewX: factors.skewX * -1,
          skewY: factors.skewY * -1,
        };

        const before = getPrintAreaPivotOffset(pa, factors);
        const after = getPrintAreaPivotOffset(pa, nextFactors);

        const left =
          pa.left +
          (before.x * Math.cos(oldRad) - before.y * Math.sin(oldRad)) -
          (after.x * Math.cos(newRad) - after.y * Math.sin(newRad));
        const top =
          pa.top +
          (before.x * Math.sin(oldRad) + before.y * Math.cos(oldRad)) -
          (after.x * Math.sin(newRad) + after.y * Math.cos(newRad));

        return {
          ...pa,
          scaleX: isHorizontal ? pa.scaleX * -1 : pa.scaleX,
          scaleY: isHorizontal ? pa.scaleY : pa.scaleY * -1,
          skewX: -pa.skewX,
          skewY: -pa.skewY,
          rotation: normalizeRotationDeg(computedRotation - presetRotate),
          left,
          top,
        };
      }),
    );

    // Sync printAreaTransform.rotation since flip changes rotation too
    useMockupEditorStore.setState((s) => ({
      printAreaTransform: { ...s.printAreaTransform, rotation: computedRotation },
    }));
  }, [flipAction, selectedPrintAreaId, setPrintAreas]);

  // ---- 4. rotate90Action → PA data (rotation + position adjustment) + sync printAreaTransform ----
  // Deduplicated by counter.
  // Adjusts left/top so the PA rotates around its visual center, not the origin.
  useEffect(() => {
    if (rotate90Action <= 0 || rotate90Action === lastRotate90Ref.current) return;
    lastRotate90Ref.current = rotate90Action;
    if (!selectedPrintAreaId) return;

    // Flag: the printAreaTransform update below is internal
    skipNextSyncRef.current = true;
    const id = selectedPrintAreaId;
    let computedRotation = 0;

    // Use setPrintAreas callback to read current PA data directly
    setPrintAreas((arr) =>
      arr.map((pa) => {
        if (pa.id !== id) return pa;

        computedRotation = normalizeRotationDeg(pa.rotation + 90);

        const rad = (normalizeRotationDeg(pa.rotation) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const { x: lCx, y: lCy } = getPrintAreaPivotOffset(pa);

        // Keep visual center in place: compensate for 90° rotation around origin
        const newLeft = pa.left + lCx * (cos + sin) + lCy * (cos - sin);
        const newTop = pa.top + lCx * (sin - cos) + lCy * (cos + sin);

        return { ...pa, rotation: computedRotation, left: newLeft, top: newTop };
      }),
    );

    // Update printAreaTransform so the panel displays the new rotation
    useMockupEditorStore.setState((s) => ({
      printAreaTransform: { ...s.printAreaTransform, rotation: computedRotation },
    }));
  }, [rotate90Action, selectedPrintAreaId, setPrintAreas]);

  return { skipNextTransformSync };
};
