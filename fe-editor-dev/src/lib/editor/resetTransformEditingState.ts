import { TRANSFORM_SESSION_EDITOR_FIELDS } from '@/lib/editor/transformSessionStorage';
import {
  useMockupEditorStore,
  usePerspectiveSessionStore,
  useSkewSessionStore,
  useWarpSessionStore,
} from '@/stores/mockup';
import type { MockupEditorState } from '@/stores/mockup/mockupEditorStore';

const TRANSFORM_EDITING_FIELDS = [
  ...TRANSFORM_SESSION_EDITOR_FIELDS,
  'rightPanelMode',
  'perspectiveLiveCorners',
] as const;

export function resetTransformEditingState(): void {
  const initial = useMockupEditorStore.getInitialState();
  useMockupEditorStore.setState(
    Object.fromEntries(TRANSFORM_EDITING_FIELDS.map((field) => [field, initial[field]])) as Pick<
      MockupEditorState,
      (typeof TRANSFORM_EDITING_FIELDS)[number]
    >,
  );
  useSkewSessionStore.getState().clear();
  usePerspectiveSessionStore.getState().clear();
  useWarpSessionStore.getState().clear();
}
