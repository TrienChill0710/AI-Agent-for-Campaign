'use client';

import { useEffect, type RefObject } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';

interface UseSelectionAppearanceProps {
  designImagesMap: Record<string, string>;
  updatePrintAreaAppearance: (
    id: string | undefined,
    hasDesign: boolean,
    isSelected: boolean,
  ) => void;
  prevSelectedPrintAreaIdRef: RefObject<string | null>;
}

export const useSelectionAppearance = ({
  designImagesMap,
  updatePrintAreaAppearance,
  prevSelectedPrintAreaIdRef,
}: UseSelectionAppearanceProps): void => {
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const isPrintAreaSelected = useMockupEditorStore((s) => s.isPrintAreaSelected);

  useEffect(() => {
    if (
      prevSelectedPrintAreaIdRef.current &&
      prevSelectedPrintAreaIdRef.current !== selectedPrintAreaId
    ) {
      const prevHasDesign = !!designImagesMap[prevSelectedPrintAreaIdRef.current];
      updatePrintAreaAppearance(prevSelectedPrintAreaIdRef.current, prevHasDesign, false);
    }

    if (selectedPrintAreaId) {
      const hasDesign = !!designImagesMap[selectedPrintAreaId];
      updatePrintAreaAppearance(selectedPrintAreaId, hasDesign, true);
    }

    prevSelectedPrintAreaIdRef.current = selectedPrintAreaId;
  }, [selectedPrintAreaId, designImagesMap, updatePrintAreaAppearance, prevSelectedPrintAreaIdRef]);

  useEffect(() => {
    if (!isPrintAreaSelected && prevSelectedPrintAreaIdRef.current) {
      const prevHasDesign = !!designImagesMap[prevSelectedPrintAreaIdRef.current];
      updatePrintAreaAppearance(prevSelectedPrintAreaIdRef.current, prevHasDesign, false);
    }
  }, [isPrintAreaSelected, designImagesMap, updatePrintAreaAppearance, prevSelectedPrintAreaIdRef]);
};
