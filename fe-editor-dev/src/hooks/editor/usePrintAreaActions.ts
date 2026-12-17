'use client';

import { useCallback } from 'react';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import { EditMode } from '@/enums/global.enum';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';

interface UsePrintAreaActionsProps {
  width: number;
  height: number;
  duplicatePrintArea: (id: string) => { id: string; printArea: unknown } | null;
  designImagesMap: Record<string, string>;
  setDesignImagesMap: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
}

interface UsePrintAreaActionsReturn {
  handleDuplicate: () => void;
  handleCopy: () => void;
  handlePaste: () => void;
  handleDelete: () => void;
  addPrintAreaToState: (newId: string, sourceId: string, sourceDesignUrl?: string | null) => void;
}

const createDuplicatedPrintAreaData = (
  sourcePrintAreaData: PrintAreaData,
  newId: string,
  printAreasLength: number,
  offset: number = 20,
): PrintAreaData => ({
  ...sourcePrintAreaData,
  id: newId,
  name: `Print Area ${printAreasLength + 1}`,
  left: sourcePrintAreaData.left + offset,
  top: sourcePrintAreaData.top + offset,
});

export const usePrintAreaActions = ({
  width,
  height,
  duplicatePrintArea,
  designImagesMap,
  setDesignImagesMap,
}: UsePrintAreaActionsProps): UsePrintAreaActionsReturn => {
  const clipboard = useMockupEditorStore((s) => s.clipboard);
  const setClipboard = useCallback(
    (u: typeof clipboard | ((p: typeof clipboard) => typeof clipboard)) =>
      useMockupEditorStore.setState((s) => ({
        clipboard:
          typeof u === 'function'
            ? (u as (p: typeof s.clipboard) => typeof s.clipboard)(s.clipboard)
            : u,
      })),
    [],
  );
  const printAreas = usePrintAreas();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const setSelectedPrintAreaId = useCallback(
    (id: string | null) => useMockupEditorStore.setState({ selectedPrintAreaId: id }),
    [],
  );
  const setHasPrintArea = useCallback(
    (v: boolean) => useMockupEditorStore.setState({ hasPrintArea: v }),
    [],
  );
  const setIsPrintAreaSelected = useCallback(
    (v: boolean) => useMockupEditorStore.setState({ isPrintAreaSelected: v }),
    [],
  );
  const setPanelMode = useCallback(
    (mode: EditMode) => useMockupEditorStore.setState({ rightPanelMode: mode }),
    [],
  );
  const setTriggerDuplicate = useCallback(
    (n: number) => useMockupEditorStore.setState({ triggerDuplicate: n }),
    [],
  );

  const addPrintAreaToState = useCallback(
    (newId: string, sourceId: string, sourceDesignUrl?: string | null) => {
      if (sourceDesignUrl) {
        setDesignImagesMap((prev) => ({
          ...prev,
          [newId]: sourceDesignUrl,
        }));
      }

      const sourcePrintAreaData = printAreas.find((pa) => pa.id === sourceId);
      if (sourcePrintAreaData) {
        setPrintAreas((prev) => [
          ...prev,
          createDuplicatedPrintAreaData(sourcePrintAreaData, newId, prev.length),
        ]);
      } else {
        setPrintAreas((prev) => [
          ...prev,
          createDefaultPrintArea(newId, width, height, {
            name: `Print Area ${prev.length + 1}`,
          }),
        ]);
      }

      setSelectedPrintAreaId(newId);
    },
    [printAreas, setPrintAreas, setDesignImagesMap, setSelectedPrintAreaId, width, height],
  );

  const handleDuplicate = useCallback(() => {
    setTriggerDuplicate(Date.now());
  }, [setTriggerDuplicate]);

  const handleCopy = useCallback(() => {
    if (selectedPrintAreaId) {
      const designUrl = designImagesMap[selectedPrintAreaId] || null;
      const pa = printAreas.find((p) => p.id === selectedPrintAreaId);
      setClipboard({
        printAreaId: selectedPrintAreaId,
        designImageUrl: designUrl,
        snapshot: pa ?? null,
      } as any);
    }
  }, [selectedPrintAreaId, designImagesMap, setClipboard, printAreas]);

  const handlePaste = useCallback(() => {
    if (!clipboard?.printAreaId) return;
    let result: { id: string } | null = null;
    try {
      result = duplicatePrintArea(clipboard.printAreaId) as any;
    } catch {}
    if (result) {
      addPrintAreaToState(result.id, clipboard.printAreaId, clipboard.designImageUrl);
      // Cascading: lần sau paste từ bản vừa tạo
      const snap: any = (clipboard as any).snapshot;
      const newSnapshot = snap
        ? { ...snap, id: result.id, left: snap.left + 20, top: snap.top + 20 }
        : null;
      setClipboard({
        printAreaId: result.id,
        designImageUrl: clipboard.designImageUrl,
        snapshot: newSnapshot ?? undefined,
      } as any);
      return;
    }
    // Fallback khi source đã bị xóa sau Cut: dùng snapshot trong clipboard
    const snap = (clipboard as any).snapshot as PrintAreaData | undefined;
    if (snap) {
      const newId = `pa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newPa = createDuplicatedPrintAreaData(snap, newId, printAreas.length);
      setPrintAreas((prev) => [...prev, newPa]);
      setSelectedPrintAreaId(newId);
      setClipboard({
        printAreaId: newId,
        designImageUrl: newPa.designImage ?? null,
        snapshot: newPa,
      } as any);
    }
  }, [
    clipboard,
    duplicatePrintArea,
    addPrintAreaToState,
    setClipboard,
    printAreas,
    setPrintAreas,
    setSelectedPrintAreaId,
  ]);

  const handleDelete = useCallback(() => {
    setHasPrintArea(false);
    setIsPrintAreaSelected(false);
    setPanelMode(EditMode.TUTORIAL);
  }, [setHasPrintArea, setIsPrintAreaSelected, setPanelMode]);

  return {
    handleDuplicate,
    handleCopy,
    handlePaste,
    handleDelete,
    addPrintAreaToState,
  };
};
