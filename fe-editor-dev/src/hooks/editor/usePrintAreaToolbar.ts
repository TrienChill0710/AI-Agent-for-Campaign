'use client';

import { createElement, useCallback } from 'react';
import { toast } from 'sonner';
import {
  useMockupEditorStore,
  usePrintAreas,
  useSkewSessionStore,
  usePerspectiveSessionStore,
  useWarpSessionStore,
  selectIsTransformMode,
} from '@/stores/mockup';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { EditMode } from '@/enums/global.enum';
import { generateId } from '@makeit-pod/core/shared/id';
import { PRINT_AREA_OFFSET_X, PRINT_AREA_OFFSET_Y } from '@makeit-pod/core/mockup/model/defaults';
import { useGeneralModal } from '@/hooks/useModal.hook';
import {
  checkTransformConflict,
  clearLiveKonvaSkew,
  clearPerspective,
  clearSkew,
  clearWarpConflicts,
  cloneWarpData,
  type TransformTool,
} from '@/hooks/editor/transformConflict';
import { TransformConflictModal } from '@/components/mockup/editor/modals/TransformConflictModal';

export const usePrintAreaToolbar = () => {
  const printAreas = usePrintAreas();
  const setPrintAreas = useMockupEditorStore((s) => s.setPrintAreas);
  const addPrintArea = useMockupEditorStore((s) => s.addPrintArea);
  const { handleOpen: openGeneralModal, handleClose: closeGeneralModal } = useGeneralModal();

  const handleDelete = useCallback(() => {
    const state = useMockupEditorStore.getState();
    const id = state.selectedNodeId;
    if (!id) return;
    // Block deletion while a transform session (skew/perspective/warp) is
    // active. Deleting the print area mid-session would leave the session
    // store holding mesh/skew/perspective data referencing a non-existent
    // print area (orphaned 'mo coi' session). The user must exit the
    // transform mode (Done) before deleting.
    if (selectIsTransformMode(state)) return;

    setPrintAreas((prev) => prev.filter((pa) => pa.id !== id));
    // Defense in depth: clear any stale session data so a previous
    // (already-exited) transform session can't leak into the next one.
    useSkewSessionStore.getState().clear();
    usePerspectiveSessionStore.getState().clear();
    useWarpSessionStore.getState().clear();
    useMockupEditorStore.setState({
      selectedNodeId: null,
      selectedPrintAreaId: null,
      isPrintAreaSelected: false,
      selectedLayerType: null,
      rightPanelMode: EditMode.TUTORIAL,
    });
  }, [setPrintAreas]);

  // Copy: lưu id vào clipboard store, không duplicate ngay
  const handleCopy = useCallback(() => {
    const id = useMockupEditorStore.getState().selectedNodeId;
    if (!id) return;
    const pa = printAreas.find((p) => p.id === id);
    if (!pa) return;
    useMockupEditorStore.setState({
      clipboard: { printAreaId: id, designImageUrl: pa.designImage ?? null, snapshot: pa },
    });
  }, [printAreas]);

  // Paste: tạo bản sao từ clipboard — mỗi lần chéo xuống 20px (cascading)
  const handlePaste = useCallback(() => {
    const { clipboard } = useMockupEditorStore.getState();
    if (!clipboard?.printAreaId) return;
    const snap = (clipboard as any).snapshot as PrintAreaData | undefined;
    const current = printAreas.find((pa) => pa.id === clipboard.printAreaId);
    const base: any = snap ?? current;
    if (!base) return;
    const newId = `pa_${generateId()}`;
    const copy: PrintAreaData = {
      ...base,
      id: newId,
      name: base.name,
      left: base.left + PRINT_AREA_OFFSET_X,
      top: base.top + PRINT_AREA_OFFSET_Y,
      designImage: clipboard.designImageUrl ?? base.designImage,
    };
    addPrintArea(copy);
    // Cập nhật clipboard và selection để lần paste kế tiếp chéo tiếp
    useMockupEditorStore.setState({
      clipboard: { printAreaId: newId, designImageUrl: copy.designImage ?? null, snapshot: copy },
      selectedNodeId: newId,
      selectedPrintAreaId: newId,
      isPrintAreaSelected: true,
    });
  }, [printAreas, addPrintArea]);

  // Duplicate: copy + paste ngay, offset 20px
  const handleDuplicate = useCallback(() => {
    const id = useMockupEditorStore.getState().selectedNodeId;
    if (!id) return;
    const source = printAreas.find((pa) => pa.id === id);
    if (!source) return;
    const newId = `pa_${generateId()}`;
    const copy: PrintAreaData = {
      ...source,
      id: newId,
      name: source.name,
      left: source.left + PRINT_AREA_OFFSET_X,
      top: source.top + PRINT_AREA_OFFSET_Y,
    };
    addPrintArea(copy);
  }, [printAreas, addPrintArea]);

  const resetSkew = useCallback(
    (printAreaId: string) => {
      setPrintAreas((prev) => prev.map((pa) => (pa.id === printAreaId ? clearSkew(pa) : pa)));
    },
    [setPrintAreas],
  );

  const resetPerspective = useCallback(
    (printAreaId: string) => {
      setPrintAreas((prev) =>
        prev.map((pa) => (pa.id === printAreaId ? clearPerspective(pa) : pa)),
      );
    },
    [setPrintAreas],
  );

  const resetWarp = useCallback(
    (printAreaId: string) => {
      setPrintAreas((prev) =>
        prev.map((pa) => (pa.id === printAreaId ? { ...pa, warp: undefined } : pa)),
      );
      useWarpSessionStore.getState().clear();
      useMockupEditorStore.setState({
        warpValues: { strength: 0, horizontal: 0, vertical: 0 },
        warpMeshHandles: [],
        warpSourceMeshHandles: [],
        warpMeshTriangles: [],
        warpMeshEdges: [],
        warpAnchors: [],
      });
    },
    [setPrintAreas],
  );

  const openSkewMode = useCallback(
    (printArea?: PrintAreaData) => {
      const state = useMockupEditorStore.getState();
      const id = state.selectedPrintAreaId ?? state.selectedNodeId;
      const pa = printArea ?? (id ? printAreas.find((p) => p.id === id) : undefined);
      const horizontalSkew = pa?.skewX ?? 0;
      const verticalSkew = pa?.skewY ?? 0;
      const skewSelectedPresetIndex = pa?.skewPresetIndex ?? null;

      useMockupEditorStore.setState({
        rightPanelMode: EditMode.SKEW,
        skewValues: { horizontalSkew, verticalSkew },
        skewSelectedPresetIndex,
      });

      useSkewSessionStore.getState().reset(
        {
          horizontalSkew,
          verticalSkew,
          skewSelectedPresetIndex,
        },
        pa
          ? {
              id: pa.id,
              left: pa.left,
              top: pa.top,
            }
          : undefined,
      );
    },
    [printAreas],
  );

  const openPerspectiveMode = useCallback(
    (printArea?: PrintAreaData) => {
      const state = useMockupEditorStore.getState();
      const id = state.selectedPrintAreaId ?? state.selectedNodeId;
      const pa = printArea ?? (id ? printAreas.find((p) => p.id === id) : undefined);
      const xRotate = pa?.perspective?.xRotate ?? 0;
      const yRotate = pa?.perspective?.yRotate ?? 0;
      const zRotate = pa?.perspective?.zRotate ?? 0;
      const fov = pa?.perspective?.fov ?? 0;

      useMockupEditorStore.setState({
        rightPanelMode: EditMode.PERSPECTIVE,
        perspectiveValues: { xRotate, yRotate, zRotate, fov },
      });

      usePerspectiveSessionStore.getState().reset(
        { xRotate, yRotate, zRotate, fov },
        pa
          ? {
              id: pa.id,
              left: pa.left,
              top: pa.top,
              width: pa.width,
              height: pa.height,
              perspective: {
                xRotate,
                yRotate,
                zRotate,
                fov,
                ...(pa.perspective?.cornerDelta ? { cornerDelta: pa.perspective.cornerDelta } : {}),
              },
            }
          : undefined,
      );
    },
    [printAreas],
  );

  const openWarpMode = useCallback(
    (printArea?: PrintAreaData) => {
      const state = useMockupEditorStore.getState();
      const id = state.selectedPrintAreaId ?? state.selectedNodeId;
      const pa = printArea ?? (id ? printAreas.find((item) => item.id === id) : undefined);
      if (!id || !pa) return;

      const warpData = cloneWarpData(pa);

      useMockupEditorStore.setState({
        selectedNodeId: id,
        selectedPrintAreaId: id,
        selectedPrintAreaIds: [],
        isPrintAreaSelected: true,
        selectedLayerType: 'print-area',
        skewValues: { horizontalSkew: 0, verticalSkew: 0 },
        skewSelectedPresetIndex: null,
        perspectiveValues: { xRotate: 0, yRotate: 0, zRotate: 0, fov: 0 },
        perspectiveLiveCorners: null,
        rightPanelMode: EditMode.WARP,
        warpValues: warpData.sliders,
        warpMeshHandles: warpData.meshHandles,
        warpSourceMeshHandles: warpData.sourceMeshHandles,
        warpMeshTriangles: warpData.meshTriangles,
        warpMeshEdges: warpData.meshEdges,
        warpAnchors: warpData.anchors,
      });

      useWarpSessionStore.getState().reset(warpData);
    },
    [printAreas],
  );

  const openTransformModeWithConflictCheck = useCallback(
    (targetTool: TransformTool, openMode: (printArea?: PrintAreaData) => void) => {
      const state = useMockupEditorStore.getState();
      // D6: transform applies to a single selected PA only.
      if (state.selectedPrintAreaIds.length > 1) return;
      const selectedPrintAreaId = state.selectedPrintAreaId ?? state.selectedNodeId;
      const selectedPrintArea = selectedPrintAreaId
        ? printAreas.find((printArea) => printArea.id === selectedPrintAreaId)
        : undefined;

      const { conflictingTool, hasConflict } = checkTransformConflict({
        targetTool,
        printArea: selectedPrintArea,
      });

      if (!hasConflict || !conflictingTool) {
        openMode();
        return;
      }

      const handleApply = () => {
        let nextPrintArea = selectedPrintArea;

        if (selectedPrintAreaId) {
          if (targetTool === 'warp' && nextPrintArea) {
            const liveSkewSource = nextPrintArea;
            const clearedPrintArea = clearWarpConflicts(nextPrintArea);
            nextPrintArea = clearedPrintArea;
            setPrintAreas((prev) =>
              prev.map((printArea) =>
                printArea.id === selectedPrintAreaId ? clearedPrintArea : printArea,
              ),
            );
            clearLiveKonvaSkew(selectedPrintAreaId, liveSkewSource);
          }

          if (conflictingTool === 'skew') {
            if (targetTool === 'warp') {
              useSkewSessionStore.getState().clear();
              useMockupEditorStore.setState({
                skewValues: { horizontalSkew: 0, verticalSkew: 0 },
                skewSelectedPresetIndex: null,
              });
            } else {
              resetSkew(selectedPrintAreaId);
              nextPrintArea = nextPrintArea ? clearSkew(nextPrintArea) : nextPrintArea;
            }
          }

          if (conflictingTool === 'perspective') {
            if (targetTool === 'warp') {
              usePerspectiveSessionStore.getState().clear();
              useMockupEditorStore.setState({
                perspectiveValues: { xRotate: 0, yRotate: 0, zRotate: 0, fov: 0 },
                perspectiveLiveCorners: null,
              });
            } else {
              resetPerspective(selectedPrintAreaId);
              nextPrintArea = nextPrintArea ? clearPerspective(nextPrintArea) : nextPrintArea;
            }
          }

          if (conflictingTool === 'warp') {
            resetWarp(selectedPrintAreaId);
            nextPrintArea = nextPrintArea ? { ...nextPrintArea, warp: undefined } : nextPrintArea;
          }
        }

        closeGeneralModal();
        openMode(nextPrintArea);
      };

      openGeneralModal({
        isOpen: true,
        title: '',
        isCloseIcon: false,
        isDismissable: false,
        width: 522,
        overlayClassName: 'bg-black/10 backdrop-blur-[10px]',
        component: createElement(TransformConflictModal, {
          conflictingTool,
          onApply: handleApply,
          onCancel: closeGeneralModal,
        }),
      });
    },
    [
      closeGeneralModal,
      openGeneralModal,
      printAreas,
      resetPerspective,
      resetSkew,
      resetWarp,
      setPrintAreas,
    ],
  );

  const handleSkew = useCallback(() => {
    openTransformModeWithConflictCheck('skew', openSkewMode);
  }, [openSkewMode, openTransformModeWithConflictCheck]);

  const handlePerspective = useCallback(() => {
    openTransformModeWithConflictCheck('perspective', openPerspectiveMode);
  }, [openPerspectiveMode, openTransformModeWithConflictCheck]);

  const handleWarp = useCallback(() => {
    openTransformModeWithConflictCheck('warp', openWarpMode);
  }, [openTransformModeWithConflictCheck, openWarpMode]);

  const handleTestImage = useCallback(
    (images: { id: string; name: string; preview: string; selected?: boolean }[]) => {
      const id = useMockupEditorStore.getState().selectedNodeId;
      if (!id || images.length === 0) return;
      const url = images[0].preview;
      setPrintAreas((prev) =>
        prev.map((pa) =>
          pa.id === id ? { ...pa, designImage: url, designImageUploading: false } : pa,
        ),
      );
    },
    [setPrintAreas],
  );

  const handleReleaseMask = useCallback(
    (maskId?: string, printAreaId?: string) => {
      const targetId = printAreaId ?? useMockupEditorStore.getState().selectedPrintAreaId;
      if (!targetId) return;

      let wasReleased = false;

      setPrintAreas((prev) =>
        prev.map((pa) => {
          if (pa.id !== targetId || !pa.masks?.length) return pa;

          const nextMasks = maskId
            ? pa.masks.filter((mask) => mask.id !== maskId)
            : pa.masks.slice(0, -1);

          if (nextMasks.length === pa.masks.length) {
            return pa;
          }

          wasReleased = true;
          return { ...pa, masks: nextMasks };
        }),
      );

      if (wasReleased) {
        useMockupEditorStore.setState({ previewMask: null });
        toast.success('Mask released');
      }
    },
    [setPrintAreas],
  );

  // Copy Properties: chỉ copy appearance properties (opacity, blending, artwork)
  const handleCopyProperties = useCallback(() => {
    const id = useMockupEditorStore.getState().selectedNodeId;
    if (!id) return;
    const pa = printAreas.find((p) => p.id === id);
    if (!pa) return;
    useMockupEditorStore.setState({
      propertiesClipboard: {
        opacity: pa.opacity,
        blendingMode: pa.blendingMode,
        artworkPlacement: pa.artworkPlacement,
        artworkFillMode: pa.artworkFillMode,
      },
    });
  }, [printAreas]);

  // Paste Properties: apply properties clipboard lên selected print area
  const handlePasteProperties = useCallback(() => {
    const { propertiesClipboard } = useMockupEditorStore.getState();
    if (!propertiesClipboard) return;
    const id = useMockupEditorStore.getState().selectedNodeId;
    if (!id) return;
    setPrintAreas((prev) =>
      prev.map((pa) =>
        pa.id === id
          ? {
              ...pa,
              opacity: propertiesClipboard.opacity,
              blendingMode: propertiesClipboard.blendingMode,
              artworkPlacement: propertiesClipboard.artworkPlacement,
              artworkFillMode: propertiesClipboard.artworkFillMode,
            }
          : pa,
      ),
    );
    // Sync printAreaTransform so the panel shows updated values
    useMockupEditorStore.setState((s) => ({
      printAreaTransform: {
        ...s.printAreaTransform,
        opacity: propertiesClipboard.opacity,
        blendingMode: propertiesClipboard.blendingMode,
      },
    }));
  }, [setPrintAreas]);

  return {
    handleDelete,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleCopyProperties,
    handlePasteProperties,
    handleSkew,
    handlePerspective,
    handleWarp,
    handleTestImage,
    handleReleaseMask,
  };
};
