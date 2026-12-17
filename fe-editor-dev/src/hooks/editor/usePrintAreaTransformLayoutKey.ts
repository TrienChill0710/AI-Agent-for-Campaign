import { useMemo } from 'react';
import { transformLayoutChunk } from '@makeit-pod/core/mockup/transform/transformLayoutKey';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

function layoutChunk(pa: PrintAreaData) {
  return transformLayoutChunk({
    x: pa.left,
    y: pa.top,
    width: pa.width,
    height: pa.height,
    rotation: pa.rotation,
    scaleX: pa.scaleX,
    scaleY: pa.scaleY,
    skewX: pa.skewX,
    skewY: pa.skewY,
    skewPresetRotate: pa.skewPresetRotate,
    skewPresetScaleY: pa.skewPresetScaleY,
  });
}

export function usePrintAreaTransformLayoutKey({
  printAreas,
  selectedPrintArea,
  selectedPrintAreaIds,
}: {
  printAreas: PrintAreaData[];
  selectedPrintArea: PrintAreaData | undefined;
  selectedPrintAreaIds: string[];
}) {
  return useMemo(() => {
    if (selectedPrintAreaIds.length > 0) {
      const printAreaById = new Map(printAreas.map((pa) => [pa.id, pa]));
      return selectedPrintAreaIds
        .map((id) => {
          const pa = printAreaById.get(id);
          return pa ? `${id}:${layoutChunk(pa)}` : id;
        })
        .join(';');
    }

    return selectedPrintArea ? layoutChunk(selectedPrintArea) : '';
  }, [printAreas, selectedPrintArea, selectedPrintAreaIds]);
}
