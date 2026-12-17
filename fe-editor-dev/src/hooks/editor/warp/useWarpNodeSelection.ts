'use client';

import { useMockupEditorStore } from '@/stores/mockup';

export function useWarpNodeSelection(printAreaId: string | null) {
  const isSelected = useMockupEditorStore((s) =>
    printAreaId ? s.selectedNodeId === printAreaId : false,
  );
  const isMultiSelected = useMockupEditorStore((s) =>
    printAreaId ? s.selectedPrintAreaIds.includes(printAreaId) : false,
  );

  const selectWarpPrintArea = () => {
    if (!printAreaId) return;

    useMockupEditorStore.setState({
      selectedNodeId: printAreaId,
      selectedPrintAreaId: printAreaId,
      selectedPrintAreaIds: [],
      isPrintAreaSelected: true,
      selectedLayerType: 'print-area',
    });
  };

  return {
    isSelected,
    isMultiSelected,
    selectWarpPrintArea,
  };
}
