import { EditMode } from '@/enums/global.enum';
import { useMockupEditorStore } from '@/stores/mockup';

export function clearEditorSelection() {
  const state = useMockupEditorStore.getState();

  const isTransformMode =
    state.rightPanelMode === EditMode.PERSPECTIVE ||
    state.rightPanelMode === EditMode.SKEW ||
    state.rightPanelMode === EditMode.WARP;

  if (isTransformMode) {
    return;
  }

  if (
    !state.selectedNodeId &&
    !state.selectedPrintAreaId &&
    state.selectedPrintAreaIds.length === 0 &&
    !state.selectedLayerType &&
    !state.isPrintAreaSelected
  ) {
    return;
  }

  useMockupEditorStore.setState({
    selectedNodeId: null,
    selectedPrintAreaId: null,
    selectedPrintAreaIds: [],
    isPrintAreaSelected: false,
    selectedLayerType: null,
    rightPanelMode: EditMode.TUTORIAL,
  });
}
