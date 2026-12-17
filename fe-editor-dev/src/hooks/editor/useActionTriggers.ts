'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import type { PrintAreaTransform } from '@makeit-pod/core/mockup/model/mockup';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import type { FlipType } from '@/stores/mockup/types';

interface UseActionTriggersProps {
  alignPrintArea: (id: string | undefined, type: AlignmentType) => void;
  flipPrintArea: (id: string | undefined, type: FlipType) => void;
  rotatePrintArea90: (id: string | undefined) => number | undefined;
  duplicatePrintArea: (id: string) => { id: string; printArea: unknown } | null;
  width: number;
  height: number;
  designImagesMap: Record<string, string>;
  setDesignImagesMap: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
}

export const useActionTriggers = ({
  alignPrintArea,
  flipPrintArea,
  rotatePrintArea90,
  duplicatePrintArea,
  width,
  height,
  designImagesMap,
  setDesignImagesMap,
}: UseActionTriggersProps): void => {
  const triggerDuplicate = useMockupEditorStore((s) => s.triggerDuplicate);
  const alignmentAction = useMockupEditorStore((s) => s.alignmentAction);
  const flipAction = useMockupEditorStore((s) => s.flipAction);
  const rotate90Action = useMockupEditorStore((s) => s.rotate90Action);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const printAreas = usePrintAreas();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const setPrintAreaTransform = useCallback(
    (u: PrintAreaTransform | ((p: PrintAreaTransform) => PrintAreaTransform)) =>
      useMockupEditorStore.setState((s) => ({
        printAreaTransform:
          typeof u === 'function'
            ? (u as (p: PrintAreaTransform) => PrintAreaTransform)(s.printAreaTransform)
            : u,
      })),
    [],
  );
  const setSelectedPrintAreaId = useCallback(
    (id: string | null) => useMockupEditorStore.setState({ selectedPrintAreaId: id }),
    [],
  );

  const lastDuplicateTriggerRef = useRef(0);

  useEffect(() => {
    if (alignmentAction.type && alignmentAction.timestamp > 0) {
      alignPrintArea(selectedPrintAreaId ?? undefined, alignmentAction.type);
    }
  }, [alignmentAction, selectedPrintAreaId, alignPrintArea]);

  useEffect(() => {
    if (flipAction.type && flipAction.timestamp > 0) {
      flipPrintArea(selectedPrintAreaId ?? undefined, flipAction.type);
    }
  }, [flipAction, selectedPrintAreaId, flipPrintArea]);

  useEffect(() => {
    if (rotate90Action > 0) {
      const newAngle = rotatePrintArea90(selectedPrintAreaId ?? undefined);
      if (newAngle !== undefined) {
        setPrintAreaTransform((prev) => ({ ...prev, rotation: newAngle }));
      }
    }
  }, [rotate90Action, selectedPrintAreaId, rotatePrintArea90, setPrintAreaTransform]);

  useEffect(() => {
    if (
      triggerDuplicate > 0 &&
      triggerDuplicate !== lastDuplicateTriggerRef.current &&
      selectedPrintAreaId
    ) {
      lastDuplicateTriggerRef.current = triggerDuplicate;
      const currentSelectedId = selectedPrintAreaId;
      const result = duplicatePrintArea(currentSelectedId);

      if (result) {
        const sourceDesignUrl = designImagesMap[currentSelectedId];
        if (sourceDesignUrl) {
          setDesignImagesMap((prev) => ({
            ...prev,
            [result.id]: sourceDesignUrl,
          }));
        }

        const sourcePrintAreaData = printAreas.find((pa) => pa.id === currentSelectedId);
        if (sourcePrintAreaData) {
          const offset = 20;
          setPrintAreas((prev) => [
            ...prev,
            {
              ...sourcePrintAreaData,
              id: result.id,
              name: `Print Area ${prev.length + 1}`,
              left: sourcePrintAreaData.left + offset,
              top: sourcePrintAreaData.top + offset,
            },
          ]);
        } else {
          setPrintAreas((prev) => [
            ...prev,
            createDefaultPrintArea(result.id, width, height, {
              name: `Print Area ${prev.length + 1}`,
            }),
          ]);
        }

        setSelectedPrintAreaId(result.id);
      }
    }
  }, [
    triggerDuplicate,
    selectedPrintAreaId,
    duplicatePrintArea,
    designImagesMap,
    setDesignImagesMap,
    printAreas,
    setPrintAreas,
    setSelectedPrintAreaId,
    width,
    height,
  ]);
};
