import { useRef } from 'react';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { effectiveSkewRotation } from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';

/**
 * How far a multi-selection has been turned since it was picked, measured on its
 * first print area. The group frame and the toolbar keep that angle, so the frame
 * does not re-fit an upright box after a group rotate and follows undo.
 */
export function useGroupFrameRotation(
  printAreas: PrintAreaData[],
  selectedPrintAreaIds: string[],
): number {
  const baseRef = useRef<{ key: string; rotation: number } | null>(null);

  const first =
    selectedPrintAreaIds.length > 1
      ? printAreas.find((pa) => pa.id === selectedPrintAreaIds[0])
      : undefined;
  if (!first) {
    baseRef.current = null;
    return 0;
  }

  const key = selectedPrintAreaIds.join('|');
  const rotation = effectiveSkewRotation(first);
  if (baseRef.current?.key !== key) baseRef.current = { key, rotation };
  return rotation - baseRef.current.rotation;
}
