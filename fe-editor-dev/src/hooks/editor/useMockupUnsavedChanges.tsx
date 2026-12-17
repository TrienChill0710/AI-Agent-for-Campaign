'use client';

import { useCallback, useEffect, useState } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';

export function useMockupUnsavedChanges() {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { clearGuard, confirmLeave } = useUnsavedChangesGuard(hasUnsavedChanges);

  useEffect(() => {
    const unsubscribe = useMockupEditorStore.subscribe((next, prev) => {
      if (
        next.allPrintAreas !== prev.allPrintAreas ||
        next.allMockupImageTransforms !== prev.allMockupImageTransforms ||
        next.mockupImageTransform !== prev.mockupImageTransform ||
        next.allBackgroundTransforms !== prev.allBackgroundTransforms ||
        next.backgroundTransform !== prev.backgroundTransform ||
        next.skewValues !== prev.skewValues ||
        next.perspectiveValues !== prev.perspectiveValues ||
        next.perspectiveLiveCorners !== prev.perspectiveLiveCorners ||
        next.warpMeshHandles !== prev.warpMeshHandles ||
        next.warpAnchors !== prev.warpAnchors
      ) {
        setHasUnsavedChanges(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const clearUnsavedChanges = useCallback(() => {
    clearGuard();
    setHasUnsavedChanges(false);
  }, [clearGuard]);

  return { hasUnsavedChanges, setHasUnsavedChanges, clearUnsavedChanges, confirmLeave };
}
