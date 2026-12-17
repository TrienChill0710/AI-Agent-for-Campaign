'use client';

import { useEffect, useRef } from 'react';
import { SKEW_PRESETS } from '@makeit-pod/core/mockup/transform/skewPresets';
import { selectIsSkewEditMode, useMockupEditorStore } from '@/stores/mockup';

export const useKonvaSkewSync = () => {
  const skewValues = useMockupEditorStore((s) => s.skewValues);
  const skewSelectedPresetIndex = useMockupEditorStore((s) => s.skewSelectedPresetIndex);
  const isSkewMode = useMockupEditorStore(selectIsSkewEditMode);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const prevRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSkewMode || !selectedPrintAreaId) {
      prevRef.current = null;
      return;
    }

    const preset = skewSelectedPresetIndex != null ? SKEW_PRESETS[skewSelectedPresetIndex] : null;

    const patch = {
      skewX: skewValues.horizontalSkew,
      skewY: skewValues.verticalSkew,
      skewPresetRotate: preset ? preset.presetRotate : 0,
      skewPresetScaleY: preset ? preset.presetScaleY : 1,
      skewPresetIndex: skewSelectedPresetIndex,
    };

    const key = JSON.stringify({ id: selectedPrintAreaId, ...patch });
    if (prevRef.current === key) return;
    prevRef.current = key;

    setPrintAreas((prev) =>
      prev.map((pa) => (pa.id === selectedPrintAreaId ? { ...pa, ...patch } : pa)),
    );
  }, [
    isSkewMode,
    selectedPrintAreaId,
    skewValues.horizontalSkew,
    skewValues.verticalSkew,
    skewSelectedPresetIndex,
    setPrintAreas,
  ]);
};
