'use client';

import { useMockupEditorStore, useSkewSessionStore } from '@/stores/mockup';
import { getSkewSessionSnapshot } from '@/lib/editor/skewSessionSnapshot';

export function useSkewPanelControls() {
  const skewValues = useMockupEditorStore((s) => s.skewValues);
  const skewSelectedPresetIndex = useMockupEditorStore((s) => s.skewSelectedPresetIndex);

  const setSkewValues = (nextValues: typeof skewValues) => {
    useMockupEditorStore.setState({ skewValues: nextValues });
  };

  const handleReset = () => {
    const state = useMockupEditorStore.getState();
    const selectedId = state.selectedPrintAreaId;
    const baselinePrintArea = useSkewSessionStore.getState().baselinePrintArea;
    const shouldRestoreBaselinePosition =
      !!selectedId && !!baselinePrintArea && baselinePrintArea.id === selectedId;

    useMockupEditorStore.setState({
      skewValues: { horizontalSkew: 0, verticalSkew: 0 },
      skewSelectedPresetIndex: null,
    });
    if (!selectedId) return;

    useMockupEditorStore.getState().setPrintAreas((areas) =>
      areas.map((printArea) =>
        printArea.id === selectedId
          ? {
              ...printArea,
              ...(shouldRestoreBaselinePosition
                ? {
                    left: baselinePrintArea.left,
                    top: baselinePrintArea.top,
                  }
                : {}),
              skewX: 0,
              skewY: 0,
              skewPresetRotate: 0,
              skewPresetScaleY: 1,
              skewPresetIndex: null,
            }
          : printArea,
      ),
    );
  };

  const commitSession = () => {
    useSkewSessionStore.getState().commitFromEditor(getSkewSessionSnapshot());
  };

  return {
    skewValues,
    skewSelectedPresetIndex,
    setSkewValues,
    commitSession,
    handleReset,
    setSelectedPresetIndex: (presetIndex: number | null) =>
      useMockupEditorStore.setState({ skewSelectedPresetIndex: presetIndex }),
  };
}
