export * from './types';
export { useMockupWorkspaceStore, type MockupWorkspaceState } from './mockupWorkspaceStore';
export {
  useMockupEditorStore,
  sanitizePrintAreaImageUrls,
  type MockupEditorState,
  type EditorSnapshot,
  beginMockupSwitch,
  endMockupSwitch,
} from './mockupEditorStore';
export {
  selectIsSkewEditMode,
  selectIsPerspectiveEditMode,
  selectIsTransformMode,
} from './rightPanelModeSelectors';
export { useSkewSessionStore, type SkewSessionSnapshot } from './skewSessionStore';
export {
  usePerspectiveSessionStore,
  type PerspectiveSessionSnapshot,
} from './perspectiveSessionStore';
export { useWarpSessionStore, type WarpSnapshot } from './warpSessionStore';

import { useMockupWorkspaceStore } from './mockupWorkspaceStore';
import { useMockupEditorStore } from './mockupEditorStore';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';

const EMPTY_PRINT_AREAS: PrintAreaData[] = [];

export function usePrintAreas(): PrintAreaData[] {
  const activeId = useMockupWorkspaceStore((s) => s.activeMockupId) ?? DEFAULT_MOCKUP_KEY;
  return useMockupEditorStore((s) => {
    const list = s.allPrintAreas[activeId];
    return list ?? EMPTY_PRINT_AREAS;
  });
}
