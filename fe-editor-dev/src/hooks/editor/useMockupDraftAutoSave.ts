'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useMockupRouteId } from '@/hooks/editor/useMockupRouteId';
import {
  selectIsTransformMode,
  useMockupEditorStore,
  useMockupWorkspaceStore,
} from '@/stores/mockup';
import type { EditorSnapshot } from '@/stores/mockup/mockupEditorStore';
import { resolveDraftKey, saveDraft, mockupContentKey } from '@/lib/editor/mockupDraftStorage';
import { debounce } from '@/utils/debounce';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';

const AUTOSAVE_DELAY_MS = 3500;

function readSnapshot(): EditorSnapshot {
  const s = useMockupEditorStore.getState();
  const activeId = useMockupWorkspaceStore.getState().activeMockupId ?? DEFAULT_MOCKUP_KEY;
  return {
    printAreas: s.allPrintAreas[activeId] ?? [],
    mockupImageTransform: s.mockupImageTransform,
    backgroundTransform: s.backgroundTransform,
  };
}

export function useMockupDraftAutoSave(routeMockupId?: string) {
  const mockupId = useMockupRouteId(routeMockupId);
  const draftKey = resolveDraftKey(mockupId);
  const nameRef = useRef('Untitled');
  const lastWrittenKeyRef = useRef<string | null>(null);

  const scheduleSave = useMemo(
    () =>
      debounce(() => {
        if (selectIsTransformMode(useMockupEditorStore.getState())) return;
        const snapshot = readSnapshot();
        const key = mockupContentKey(snapshot);
        if (key === lastWrittenKeyRef.current) return;
        lastWrittenKeyRef.current = key;
        void saveDraft(draftKey, nameRef.current, snapshot, key);
      }, AUTOSAVE_DELAY_MS),
    [draftKey],
  );

  useEffect(() => {
    const unsubscribe = useMockupEditorStore.subscribe((next, prev) => {
      const leftTransformMode = selectIsTransformMode(prev) && !selectIsTransformMode(next);
      if (
        leftTransformMode ||
        next.allPrintAreas !== prev.allPrintAreas ||
        next.allMockupImageTransforms !== prev.allMockupImageTransforms ||
        next.allBackgroundTransforms !== prev.allBackgroundTransforms ||
        next.mockupImageTransform !== prev.mockupImageTransform ||
        next.backgroundTransform !== prev.backgroundTransform ||
        next.skewValues !== prev.skewValues ||
        next.perspectiveValues !== prev.perspectiveValues ||
        next.perspectiveLiveCorners !== prev.perspectiveLiveCorners ||
        next.warpMeshHandles !== prev.warpMeshHandles ||
        next.warpAnchors !== prev.warpAnchors
      ) {
        scheduleSave();
      }
    });
    return () => {
      unsubscribe();
      scheduleSave.cancel();
    };
  }, [scheduleSave]);

  useEffect(() => {
    const unsubscribe = useMockupWorkspaceStore.subscribe((next, prev) => {
      if (next.selectedMockups === prev.selectedMockups) return;
      const active = next.selectedMockups.find((m) => m.id === next.activeMockupId);
      if (active) {
        nameRef.current = active.name;
        scheduleSave();
      }
    });
    return () => unsubscribe();
  }, [scheduleSave]);
}
