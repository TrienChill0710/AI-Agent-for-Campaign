import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';
import type { SkewSessionSnapshot } from '@/stores/mockup/skewSessionStore';

export function getSkewSessionSnapshot(printAreaId?: string | null): SkewSessionSnapshot {
  const state = useMockupEditorStore.getState();
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  const id = printAreaId ?? state.selectedPrintAreaId ?? state.selectedNodeId;
  const printArea = id ? (state.allPrintAreas[activeId] ?? []).find((pa) => pa.id === id) : null;

  return {
    horizontalSkew: state.skewValues.horizontalSkew,
    verticalSkew: state.skewValues.verticalSkew,
    skewSelectedPresetIndex: state.skewSelectedPresetIndex,
    printArea: printArea ? { id: printArea.id, left: printArea.left, top: printArea.top } : null,
  };
}
