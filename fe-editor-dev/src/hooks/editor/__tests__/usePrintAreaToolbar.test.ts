import { beforeEach, describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import { useMockupEditorStore } from '@/stores/mockup';
import {
  useSkewSessionStore,
  usePerspectiveSessionStore,
  useWarpSessionStore,
} from '@/stores/mockup';
import { EditMode } from '@/enums/global.enum';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';

// T5: deleting a print area during a transform session must be blocked,
// and a non-transform delete must clear the session stores so no
// orphaned 'mo coi' session referencing a deleted print area remains.

function pa(overrides: Partial<PrintAreaData> & { id: string }): PrintAreaData {
  return {
    ...createDefaultPrintArea(overrides.id, 500, 500),
    name: `PA ${overrides.id}`,
    ...overrides,
  };
}

function seed(areas: PrintAreaData[], mode: EditMode = EditMode.TUTORIAL) {
  useMockupEditorStore.setState({
    allPrintAreas: { [DEFAULT_MOCKUP_KEY]: areas },
    selectedPrintAreaId: areas[0]?.id ?? null,
    selectedPrintAreaIds: areas[0] ? [areas[0].id] : [],
    isPrintAreaSelected: areas.length > 0,
    selectedLayerType: areas.length > 0 ? 'print-area' : null,
    selectedNodeId: areas[0]?.id ?? null,
    rightPanelMode: mode,
  });
}

describe('usePrintAreaToolbar handleDelete (T5)', () => {
  beforeEach(() => {
    useMockupEditorStore.setState({
      allPrintAreas: {},
      selectedPrintAreaId: null,
      selectedPrintAreaIds: [],
      isPrintAreaSelected: false,
      selectedLayerType: null,
      selectedNodeId: null,
      rightPanelMode: EditMode.TUTORIAL,
    });
    useSkewSessionStore.getState().clear();
    usePerspectiveSessionStore.getState().clear();
    useWarpSessionStore.getState().clear();
  });

  it('blocks delete during Skew mode (print area survives)', () => {
    seed([pa({ id: 'pa1' })], EditMode.SKEW);
    const { result } = renderHook(() => usePrintAreaToolbar());
    act(() => {
      result.current.handleDelete();
    });
    expect(useMockupEditorStore.getState().allPrintAreas[DEFAULT_MOCKUP_KEY]).toHaveLength(1);
    expect(useMockupEditorStore.getState().rightPanelMode).toBe(EditMode.SKEW);
  });

  it('blocks delete during Perspective mode', () => {
    seed([pa({ id: 'pa1' })], EditMode.PERSPECTIVE);
    const { result } = renderHook(() => usePrintAreaToolbar());
    act(() => {
      result.current.handleDelete();
    });
    expect(useMockupEditorStore.getState().allPrintAreas[DEFAULT_MOCKUP_KEY]).toHaveLength(1);
  });

  it('blocks delete during Warp mode', () => {
    seed([pa({ id: 'pa1' })], EditMode.WARP);
    const { result } = renderHook(() => usePrintAreaToolbar());
    act(() => {
      result.current.handleDelete();
    });
    expect(useMockupEditorStore.getState().allPrintAreas[DEFAULT_MOCKUP_KEY]).toHaveLength(1);
  });

  it('deletes and clears session stores outside transform mode', () => {
    seed([pa({ id: 'pa1' }), pa({ id: 'pa2' })], EditMode.TUTORIAL);
    // Seed stale session data to verify it gets cleared.
    useSkewSessionStore.setState({
      present: { horizontalSkew: 1, verticalSkew: 1, skewSelectedPresetIndex: null } as never,
    });
    usePerspectiveSessionStore.setState({
      present: { xRotate: 1, yRotate: 0, zRotate: 0, fov: 0 } as never,
    });
    const { result } = renderHook(() => usePrintAreaToolbar());
    act(() => {
      result.current.handleDelete();
    });
    expect(useMockupEditorStore.getState().allPrintAreas[DEFAULT_MOCKUP_KEY]).toHaveLength(1);
    expect(useMockupEditorStore.getState().rightPanelMode).toBe(EditMode.TUTORIAL);
    expect(useSkewSessionStore.getState().present).toBeNull();
    expect(usePerspectiveSessionStore.getState().present).toBeNull();
    expect(useWarpSessionStore.getState().present).toBeNull();
  });
});
