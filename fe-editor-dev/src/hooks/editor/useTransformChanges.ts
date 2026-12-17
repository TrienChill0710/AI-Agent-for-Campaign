'use client';

import { useEffect, useRef } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import type { PrintAreaTransform } from '@makeit-pod/core/mockup/model/mockup';

interface UseTransformChangesProps {
  setPrintAreaSize: (id: string | undefined, width: number, height: number) => void;
  setPrintAreaRotation: (id: string | undefined, rotation: number) => void;
  setDesignOpacity: (id: string | undefined, opacity: number) => void;
  setDesignBlendingMode: (id: string | undefined, blendingMode: string) => void;
}

export const useTransformChanges = ({
  setPrintAreaSize,
  setPrintAreaRotation,
  setDesignOpacity,
  setDesignBlendingMode,
}: UseTransformChangesProps): void => {
  const printAreaTransform = useMockupEditorStore((s) => s.printAreaTransform);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const prevTransformRef = useRef<PrintAreaTransform>(printAreaTransform);

  useEffect(() => {
    const prev = prevTransformRef.current;

    // Check if size changed
    if (prev.width !== printAreaTransform.width || prev.height !== printAreaTransform.height) {
      setPrintAreaSize(
        selectedPrintAreaId ?? undefined,
        printAreaTransform.width,
        printAreaTransform.height,
      );
    }

    // Check if rotation changed
    if (prev.rotation !== printAreaTransform.rotation) {
      setPrintAreaRotation(selectedPrintAreaId ?? undefined, printAreaTransform.rotation);
    }

    // Check if opacity changed
    if (prev.opacity !== printAreaTransform.opacity) {
      setDesignOpacity(selectedPrintAreaId ?? undefined, printAreaTransform.opacity);
    }

    // Check if blending mode changed
    if (prev.blendingMode !== printAreaTransform.blendingMode) {
      setDesignBlendingMode(selectedPrintAreaId ?? undefined, printAreaTransform.blendingMode);
    }

    prevTransformRef.current = printAreaTransform;
  }, [
    printAreaTransform,
    selectedPrintAreaId,
    setPrintAreaSize,
    setPrintAreaRotation,
    setDesignOpacity,
    setDesignBlendingMode,
  ]);
};
