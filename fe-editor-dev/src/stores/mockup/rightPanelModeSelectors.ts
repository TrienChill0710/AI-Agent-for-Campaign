import { EditMode } from '@/enums/global.enum';
import type { MockupEditorState } from './mockupEditorStore';

export const selectIsSkewEditMode = (s: MockupEditorState) => s.rightPanelMode === EditMode.SKEW;

export const selectIsPerspectiveEditMode = (s: MockupEditorState) =>
  s.rightPanelMode === EditMode.PERSPECTIVE;

/** True when any transform mode (skew/perspective/warp) is active. */
export const selectIsTransformMode = (s: MockupEditorState) =>
  s.rightPanelMode === EditMode.SKEW ||
  s.rightPanelMode === EditMode.PERSPECTIVE ||
  s.rightPanelMode === EditMode.WARP;
