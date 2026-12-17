import { useCallback } from 'react';
import type Konva from 'konva';
import { EditMode } from '@/enums/global.enum';
import { useMockupEditorStore } from '@/stores/mockup';
import { togglePrintAreaMultiSelect } from '@/lib/editor/togglePrintAreaMultiSelect';
import { clearEditorSelection } from '@/lib/editor/clearEditorSelection';
import { MOCKUP_IMAGE_NODE_ID } from '@/components/mockup/editor/nodes/MockupImageNode';

export function useCanvasSelection() {
  const selectedNodeId = useMockupEditorStore((s) => s.selectedNodeId);
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const selectedLayerType = useMockupEditorStore((s) => s.selectedLayerType);

  const handleSelect = useCallback(
    (id: string, e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const mode = useMockupEditorStore.getState().rightPanelMode;
      const isTransformMode =
        mode === EditMode.PERSPECTIVE || mode === EditMode.SKEW || mode === EditMode.WARP;

      const nativeEvt = e?.evt;
      if (nativeEvt && (nativeEvt.metaKey || nativeEvt.ctrlKey)) {
        const { selectedPrintAreaIds: cur, selectedPrintAreaId } = useMockupEditorStore.getState();
        useMockupEditorStore.setState({
          selectedPrintAreaIds: togglePrintAreaMultiSelect(cur, selectedPrintAreaId, id),
          selectedLayerType: 'print-area',
          ...(isTransformMode ? {} : { rightPanelMode: EditMode.PROPERTIES }),
        });
        return;
      }

      useMockupEditorStore.setState({
        selectedNodeId: id,
        selectedPrintAreaId: id,
        selectedPrintAreaIds: [],
        isPrintAreaSelected: true,
        selectedLayerType: 'print-area',
        ...(isTransformMode ? {} : { rightPanelMode: EditMode.PROPERTIES }),
      });
    },
    [],
  );

  const handleSelectMockupImage = useCallback(() => {
    const mode = useMockupEditorStore.getState().rightPanelMode;
    const isTransformMode =
      mode === EditMode.PERSPECTIVE || mode === EditMode.SKEW || mode === EditMode.WARP;
    if (isTransformMode) return;

    useMockupEditorStore.setState({
      selectedNodeId: MOCKUP_IMAGE_NODE_ID,
      selectedPrintAreaId: null,
      selectedPrintAreaIds: [],
      isPrintAreaSelected: false,
      selectedLayerType: 'mockup-image',
      rightPanelMode: EditMode.PROPERTIES,
    });
  }, []);

  const handleStagePointerDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === e.target.getStage()) {
        clearEditorSelection();
      }
    },
    [],
  );

  return {
    selectedNodeId,
    selectedPrintAreaIds,
    selectedLayerType,
    handleSelect,
    handleSelectMockupImage,
    handleStagePointerDown,
  };
}
