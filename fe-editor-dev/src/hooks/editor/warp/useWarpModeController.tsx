'use client';

import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import Button from '@/components/system/Button/Button';
import { EditMode } from '@/enums/global.enum';
import { clearWarpConflicts, cloneWarpData } from '@/hooks/editor/transformConflict';
import { normalizeWarpData } from '@makeit-pod/core/mockup/warp/normalizeWarpData';
import {
  useMockupEditorStore,
  usePerspectiveSessionStore,
  useSkewSessionStore,
  useWarpSessionStore,
} from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useGeneralModal } from '@/hooks/useModal.hook';

function hasPerspective(printArea: PrintAreaData) {
  return !!(
    printArea.perspective &&
    (printArea.perspective.xRotate !== 0 ||
      printArea.perspective.yRotate !== 0 ||
      printArea.perspective.zRotate !== 0 ||
      printArea.perspective.fov !== 0 ||
      printArea.perspective.cornerDelta?.some((corner) => corner.x !== 0 || corner.y !== 0))
  );
}

function hasSkew(printArea: PrintAreaData) {
  return (
    printArea.skewX !== 0 ||
    printArea.skewY !== 0 ||
    !!printArea.skewPresetRotate ||
    !!printArea.skewPresetScaleY
  );
}

export function useWarpMode() {
  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);

  const handleViewTutorial = () => {
    toast.info('Tutorial coming soon.');
  };

  const handleDone = () => {
    const store = useMockupEditorStore.getState();

    if (panelMode === EditMode.PERSPECTIVE && store.selectedPrintAreaId) {
      store.setPrintAreas((prev) =>
        prev.map((pa) =>
          pa.id === store.selectedPrintAreaId
            ? {
                ...pa,
                perspective: {
                  xRotate: store.perspectiveValues.xRotate,
                  yRotate: store.perspectiveValues.yRotate,
                  zRotate: store.perspectiveValues.zRotate,
                  fov: store.perspectiveValues.fov,
                  ...(pa.perspective?.cornerDelta
                    ? { cornerDelta: pa.perspective.cornerDelta }
                    : {}),
                },
              }
            : pa,
        ),
      );
    }

    if (panelMode === EditMode.WARP && store.selectedPrintAreaId) {
      const session = useWarpSessionStore.getState();
      const present = session.present;

      if (present && JSON.stringify(present) !== JSON.stringify(session.baseline)) {
        store.setPrintAreas((prev) =>
          prev.map((pa) =>
            pa.id !== store.selectedPrintAreaId
              ? pa
              : {
                  ...pa,
                  // Normalize before persisting so pa.warp always has a
                  // length-matched sourceMeshHandles and re-derived
                  // meshTriangles/meshEdges. Skipping this violates the warp
                  // invariant (protected-areas.md §4) and can corrupt mesh
                  // topology on reload / re-enter.
                  warp: normalizeWarpData(pa.width, pa.height, present),
                },
          ),
        );
      }
    }

    useSkewSessionStore.getState().clear();
    usePerspectiveSessionStore.getState().clear();
    useWarpSessionStore.getState().clear();
    useMockupEditorStore.setState({ rightPanelMode: EditMode.PROPERTIES });
  };

  return {
    handleViewTutorial,
    handleDone,
  };
}

export function useWarpModeEntry(
  setPrintAreas: (updater: PrintAreaData[] | ((prev: PrintAreaData[]) => PrintAreaData[])) => void,
) {
  const { handleOpen, handleClose } = useGeneralModal();

  const enterWarpMode = useCallback((printArea: PrintAreaData | undefined) => {
    if (!printArea) return;

    const warpData = cloneWarpData(printArea);
    useMockupEditorStore.setState({
      rightPanelMode: EditMode.WARP,
      warpValues: warpData.sliders,
      warpMeshHandles: warpData.meshHandles,
      warpSourceMeshHandles: warpData.sourceMeshHandles,
      warpMeshTriangles: warpData.meshTriangles,
      warpMeshEdges: warpData.meshEdges,
      warpAnchors: warpData.anchors,
    });
    useWarpSessionStore.getState().reset(warpData);
  }, []);

  const openConflictModal = useCallback(
    (printArea: PrintAreaData) => {
      handleOpen({
        isOpen: true,
        title: 'Replace existing transform?',
        width: 522,
        isCloseIcon: false,
        component: (
          <div className='flex flex-col gap-4'>
            <p className='text-sm text-gray-600'>
              Applying Warp will remove the current Skew/Perspective transform.
            </p>
            <div className='flex justify-end gap-3'>
              <Button variant='outline' color='neutral' size='small' onPress={handleClose}>
                Cancel
              </Button>
              <Button
                variant='fill'
                color='primary'
                size='small'
                onPress={() => {
                  const clearedPrintArea = clearWarpConflicts(printArea);
                  setPrintAreas((prev) =>
                    prev.map((item) => (item.id !== printArea.id ? item : clearedPrintArea)),
                  );
                  handleClose();
                  enterWarpMode(clearedPrintArea);
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        ),
      });
    },
    [enterWarpMode, handleClose, handleOpen, setPrintAreas],
  );

  const enterWarpWithConflictCheck = useCallback(
    (printArea: PrintAreaData | undefined) => {
      if (!printArea) return;

      if (!hasPerspective(printArea) && !hasSkew(printArea)) {
        enterWarpMode(printArea);
        return;
      }

      openConflictModal(printArea);
    },
    [enterWarpMode, openConflictModal],
  );

  return {
    enterWarpMode,
    enterWarpWithConflictCheck,
  };
}

export function useWarpNavigationGuard() {
  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);
  const { handleOpen, handleClose } = useGeneralModal();
  const hasWarpHistoryGuardRef = useRef(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      panelMode !== EditMode.WARP ||
      hasWarpHistoryGuardRef.current
    ) {
      return;
    }

    window.history.pushState({ warpGuard: true }, '', window.location.href);
    hasWarpHistoryGuardRef.current = true;
  }, [panelMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || panelMode !== EditMode.WARP) return;

    const handlePopState = () => {
      hasWarpHistoryGuardRef.current = false;
      const session = useWarpSessionStore.getState();
      const isDirty = JSON.stringify(session.present) !== JSON.stringify(session.baseline);

      if (!isDirty) {
        useWarpSessionStore.getState().clear();
        useMockupEditorStore.setState({ rightPanelMode: EditMode.PROPERTIES });
        return;
      }

      handleOpen({
        isOpen: true,
        title: 'Leave without saving?',
        width: 522,
        isCloseIcon: false,
        component: (
          <div className='flex flex-col gap-4'>
            <p className='text-sm text-gray-600'>
              Your Warp changes will be lost if you leave this screen.
            </p>
            <div className='flex justify-end gap-3'>
              <Button
                variant='outline'
                color='neutral'
                size='small'
                onPress={() => {
                  window.history.pushState({ warpGuard: true }, '', window.location.href);
                  hasWarpHistoryGuardRef.current = true;
                  handleClose();
                }}
              >
                Tiếp tục edit
              </Button>
              <Button
                variant='fill'
                color='primary'
                size='small'
                onPress={() => {
                  useWarpSessionStore.getState().clear();
                  useMockupEditorStore.setState({ rightPanelMode: EditMode.PROPERTIES });
                  handleClose();
                }}
              >
                Rời trang
              </Button>
            </div>
          </div>
        ),
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [handleClose, handleOpen, panelMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || panelMode !== EditMode.WARP) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const session = useWarpSessionStore.getState();
      const isDirty = JSON.stringify(session.present) !== JSON.stringify(session.baseline);
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [panelMode]);
}
