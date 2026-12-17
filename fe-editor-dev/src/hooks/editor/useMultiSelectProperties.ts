'use client';

import { useMemo } from 'react';
import { useMockupEditorStore, usePrintAreas } from '@/stores/mockup';
import type { BlendingMode, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { getPrintAreaPanelFrameSize, getStoredWarpBounds } from '@/lib/editor/warp/warpBounds';
import type { MixedValue } from '@/stores/mockup/types';

export interface MultiSelectProperties {
  width: MixedValue<number>;
  height: MixedValue<number>;
  rotation: MixedValue<number>;
  opacity: MixedValue<number>;
  blendingMode: MixedValue<BlendingMode>;
  isMixedTypes: boolean;
}

function computeMixed<T, V>(items: T[], getter: (t: T) => V): MixedValue<V> {
  if (items.length === 0) return { value: undefined, mixed: true };
  const first = getter(items[0]);
  const same = items.every((item) => getter(item) === first);
  return same ? { value: first, mixed: false } : { value: undefined, mixed: true };
}

const getMultiSelectSize = (pa: PrintAreaData) =>
  getStoredWarpBounds(pa) ? getPrintAreaPanelFrameSize(pa) : { width: pa.width, height: pa.height };

export function useMultiSelectProperties(): MultiSelectProperties | null {
  const selectedPrintAreaIds = useMockupEditorStore((s) => s.selectedPrintAreaIds);
  const printAreas = usePrintAreas();

  return useMemo(() => {
    if (selectedPrintAreaIds.length < 2) return null;

    const selected = printAreas.filter((pa) => selectedPrintAreaIds.includes(pa.id));
    if (selected.length < 2) return null;

    return {
      width: computeMixed(selected, (pa) => Math.round(getMultiSelectSize(pa).width)),
      height: computeMixed(selected, (pa) => Math.round(getMultiSelectSize(pa).height)),
      rotation: computeMixed(selected, (pa) => pa.rotation),
      opacity: computeMixed(selected, (pa) => pa.opacity),
      blendingMode: computeMixed(selected, (pa) => pa.blendingMode),
      isMixedTypes: false, // Currently only print areas can be multi-selected
    };
  }, [selectedPrintAreaIds, printAreas]);
}
