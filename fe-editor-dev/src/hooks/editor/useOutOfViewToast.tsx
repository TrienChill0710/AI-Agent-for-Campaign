'use client';

import { toast as sonnerToast } from 'sonner';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { getStoredWarpLayerBox } from '@/lib/editor/warp/warpBounds';

const TOAST_ID = 'out-of-view';

function rotatedFrameBox(pa: PrintAreaData) {
  const cx = pa.left + (pa.width * (pa.scaleX ?? 1)) / 2;
  const cy = pa.top + (pa.height * (pa.scaleY ?? 1)) / 2;
  const hw = (pa.width * Math.abs(pa.scaleX ?? 1)) / 2;
  const hh = (pa.height * Math.abs(pa.scaleY ?? 1)) / 2;

  const rad = ((pa.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));

  const aabbHw = hw * cos + hh * sin;
  const aabbHh = hw * sin + hh * cos;

  return { x: cx - aabbHw, y: cy - aabbHh, width: aabbHw * 2, height: aabbHh * 2 };
}

function isFullyOutOfBounds(pa: PrintAreaData, canvasWidth: number, canvasHeight: number): boolean {
  const box = getStoredWarpLayerBox(pa) ?? rotatedFrameBox(pa);

  return (
    box.x + box.width < 0 || box.x > canvasWidth || box.y + box.height < 0 || box.y > canvasHeight
  );
}

function recenter(pa: PrintAreaData, canvasWidth: number, canvasHeight: number) {
  const box = getStoredWarpLayerBox(pa);
  if (!box) {
    return {
      ...pa,
      left: (canvasWidth - pa.width * (pa.scaleX ?? 1)) / 2,
      top: (canvasHeight - pa.height * (pa.scaleY ?? 1)) / 2,
    };
  }
  return {
    ...pa,
    left: pa.left + (canvasWidth - box.width) / 2 - box.x,
    top: pa.top + (canvasHeight - box.height) / 2 - box.y,
  };
}

function recenterPrintAreas(canvasWidth: number, canvasHeight: number) {
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  const currentPAs = useMockupEditorStore.getState().allPrintAreas[activeId] ?? [];
  const updated = currentPAs.map((pa) =>
    isFullyOutOfBounds(pa, canvasWidth, canvasHeight)
      ? recenter(pa, canvasWidth, canvasHeight)
      : pa,
  );
  useMockupEditorStore.getState().setPrintAreas(updated);
  sonnerToast.dismiss(TOAST_ID);
}

/**
 * Call this imperatively after every drag/transform end.
 */
export function checkOutOfView(canvasWidth: number, canvasHeight: number) {
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  const printAreas = useMockupEditorStore.getState().allPrintAreas[activeId] ?? [];

  if (printAreas.length === 0) {
    sonnerToast.dismiss(TOAST_ID);
    return;
  }

  const anyOutOfBounds = printAreas.some((pa) => isFullyOutOfBounds(pa, canvasWidth, canvasHeight));

  if (anyOutOfBounds) {
    sonnerToast('Your content is out of view', {
      id: TOAST_ID,
      duration: 60 * 60 * 1000,
      action: {
        label: 'Show',
        onClick: () => recenterPrintAreas(canvasWidth, canvasHeight),
      },
    });
  } else {
    sonnerToast.dismiss(TOAST_ID);
  }
}
