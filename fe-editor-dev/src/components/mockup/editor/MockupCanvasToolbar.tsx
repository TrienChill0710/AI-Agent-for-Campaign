'use client';

import { useCallback, useEffect } from 'react';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_LEVELS } from '@/constants/format.constant';
import {
  selectIsSkewEditMode,
  selectIsPerspectiveEditMode,
  useMockupEditorStore,
  usePerspectiveSessionStore,
  usePrintAreas,
  useSkewSessionStore,
  useWarpSessionStore,
  type SkewSessionSnapshot,
} from '@/stores/mockup';
import type { ToolType } from '@/stores/mockup/types';
import { usePrintAreaToolbar } from '@/hooks/editor/usePrintAreaToolbar';
import { EditMode } from '@/enums/global.enum';
import { clearEditorSelection } from '@/lib/editor/clearEditorSelection';
import { CanvasToolbar } from '@/components/common/CanvasToolbar';

type PerspectiveHistoryEntry = ReturnType<
  ReturnType<typeof usePerspectiveSessionStore.getState>['undo']
>;

interface MockupCanvasToolbarProps {
  undoOverride?: {
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
  };
}

export const MockupCanvasToolbar = ({ undoOverride }: MockupCanvasToolbarProps = {}) => {
  const activeTool = useMockupEditorStore((s) => s.activeTool);
  const zoom = useMockupEditorStore((s) => s.zoomLevel);
  const selectedPrintAreaId = useMockupEditorStore((s) => s.selectedPrintAreaId);
  const printAreas = usePrintAreas();
  const canUndoGlobal = useMockupEditorStore((s) => s.canUndo);
  const canRedoGlobal = useMockupEditorStore((s) => s.canRedo);
  const canUndoSkew = useSkewSessionStore((s) => s.canUndoSkew);
  const canRedoSkew = useSkewSessionStore((s) => s.canRedoSkew);
  const canUndoPerspective = usePerspectiveSessionStore((s) => s.canUndoPerspective);
  const canRedoPerspective = usePerspectiveSessionStore((s) => s.canRedoPerspective);
  const canUndoWarp = useWarpSessionStore((s) => s.canUndo);
  const canRedoWarp = useWarpSessionStore((s) => s.canRedo);

  const panelMode = useMockupEditorStore((s) => s.rightPanelMode);
  const isSkewMode = useMockupEditorStore(selectIsSkewEditMode);
  const isPerspectiveMode = useMockupEditorStore(selectIsPerspectiveEditMode);
  const isWarpMode = panelMode === EditMode.WARP;

  const resolvedCanUndo = undoOverride
    ? undoOverride.canUndo
    : isSkewMode
      ? canUndoSkew
      : isPerspectiveMode
        ? canUndoPerspective
        : isWarpMode
          ? canUndoWarp
          : canUndoGlobal;
  const resolvedCanRedo = undoOverride
    ? undoOverride.canRedo
    : isSkewMode
      ? canRedoSkew
      : isPerspectiveMode
        ? canRedoPerspective
        : isWarpMode
          ? canRedoWarp
          : canRedoGlobal;
  const bringToFront = useMockupEditorStore((s) => s.bringToFront);
  const sendToBack = useMockupEditorStore((s) => s.sendToBack);
  const toggleVisibility = useMockupEditorStore((s) => s.toggleVisibility);

  const { handleDelete, handleCopy, handlePaste, handleDuplicate } = usePrintAreaToolbar();

  const zoomToFit = useCallback(() => {
    useMockupEditorStore.setState({ zoomLevel: 100 });
  }, []);

  const handleZoomChange = useCallback((level: number) => {
    useMockupEditorStore.setState({ zoomLevel: level });
  }, []);

  const applySkewHistoryEntry = useCallback((snap: SkewSessionSnapshot | null) => {
    if (!snap) return;

    useMockupEditorStore.setState({
      skewValues: {
        horizontalSkew: snap.horizontalSkew,
        verticalSkew: snap.verticalSkew,
      },
      skewSelectedPresetIndex: snap.skewSelectedPresetIndex,
    });

    const paSnap = snap.printArea;
    if (!paSnap) return;

    useMockupEditorStore
      .getState()
      .setPrintAreas((prev) =>
        prev.map((pa) =>
          pa.id !== paSnap.id ? pa : { ...pa, left: paSnap.left, top: paSnap.top },
        ),
      );
  }, []);

  const applySkewUndo = useCallback(() => {
    applySkewHistoryEntry(useSkewSessionStore.getState().undo());
  }, [applySkewHistoryEntry]);

  const applySkewRedo = useCallback(() => {
    applySkewHistoryEntry(useSkewSessionStore.getState().redo());
  }, [applySkewHistoryEntry]);

  const applyPerspectiveHistoryEntry = useCallback((entry: PerspectiveHistoryEntry) => {
    if (!entry) return;

    useMockupEditorStore.setState({
      perspectiveValues: {
        xRotate: entry.values.xRotate,
        yRotate: entry.values.yRotate,
        zRotate: entry.values.zRotate,
        fov: entry.values.fov,
      },
      perspectiveLiveCorners: null,
    });

    const paSnap = entry.printArea;
    if (!paSnap) return;

    useMockupEditorStore.getState().setPrintAreas((prev) =>
      prev.map((pa) =>
        pa.id !== paSnap.id
          ? pa
          : {
              ...pa,
              left: paSnap.left,
              top: paSnap.top,
              width: paSnap.width,
              height: paSnap.height,
              perspective: {
                xRotate: paSnap.perspective.xRotate,
                yRotate: paSnap.perspective.yRotate,
                zRotate: paSnap.perspective.zRotate,
                fov: paSnap.perspective.fov,
                ...(paSnap.perspective.cornerDelta
                  ? { cornerDelta: paSnap.perspective.cornerDelta }
                  : {}),
              },
            },
      ),
    );
  }, []);

  const applyPerspectiveUndo = useCallback(() => {
    applyPerspectiveHistoryEntry(usePerspectiveSessionStore.getState().undo());
  }, [applyPerspectiveHistoryEntry]);

  const applyPerspectiveRedo = useCallback(() => {
    applyPerspectiveHistoryEntry(usePerspectiveSessionStore.getState().redo());
  }, [applyPerspectiveHistoryEntry]);

  const applyWarpUndo = useCallback(() => {
    const snap = useWarpSessionStore.getState().undo();
    if (snap) {
      useMockupEditorStore.setState({
        warpValues: snap.sliders,
        warpMeshHandles: snap.meshHandles,
        warpSourceMeshHandles: snap.sourceMeshHandles ?? [],
        warpMeshTriangles: snap.meshTriangles ?? [],
        warpMeshEdges: snap.meshEdges ?? [],
        warpAnchors: snap.anchors,
      });
    }
  }, []);

  const applyWarpRedo = useCallback(() => {
    const snap = useWarpSessionStore.getState().redo();
    if (snap) {
      useMockupEditorStore.setState({
        warpValues: snap.sliders,
        warpMeshHandles: snap.meshHandles,
        warpSourceMeshHandles: snap.sourceMeshHandles ?? [],
        warpMeshTriangles: snap.meshTriangles ?? [],
        warpMeshEdges: snap.meshEdges ?? [],
        warpAnchors: snap.anchors,
      });
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isRangeInput = target instanceof HTMLInputElement && target.type === 'range';
      // Never intercept when user is typing in an input
      if (
        (target instanceof HTMLInputElement && !isRangeInput) ||
        target instanceof HTMLTextAreaElement
      )
        return;

      const meta = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;
      const key = e.key.toLowerCase();

      if (isRangeInput && !(meta && key === 'z')) return;

      const skewHist = isSkewMode;
      const perspectiveHist = isPerspectiveMode;
      const warpHist = isWarpMode;

      if (meta) {
        switch (key) {
          // ── Zoom ──────────────────────────────────────────────────────────
          case '=':
          case '+': {
            e.preventDefault();
            const idxUp = ZOOM_LEVELS.findIndex((l) => l >= zoom);
            useMockupEditorStore.setState({
              zoomLevel: Math.max(
                MIN_ZOOM,
                Math.min(MAX_ZOOM, ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, idxUp + 1)]),
              ),
            });
            break;
          }
          case '-': {
            e.preventDefault();
            const idxDown = ZOOM_LEVELS.findIndex((l) => l >= zoom);
            useMockupEditorStore.setState({
              zoomLevel: Math.max(
                MIN_ZOOM,
                Math.min(MAX_ZOOM, ZOOM_LEVELS[Math.max(0, idxDown - 1)]),
              ),
            });
            break;
          }
          case '0':
            e.preventDefault();
            if (shift) {
              // ⌘⇧0 → Zoom to fit
              zoomToFit();
            } else {
              useMockupEditorStore.setState({ zoomLevel: 100 });
            }
            break;
          // ── Clipboard ─────────────────────────────────────────────────────
          case 'c':
            e.preventDefault();
            if (!skewHist && !perspectiveHist && !warpHist) handleCopy();
            break;
          case 'v':
            e.preventDefault();
            if (!skewHist && !perspectiveHist && !warpHist) handlePaste();
            break;
          case 'd':
            e.preventDefault();
            if (!skewHist && !perspectiveHist && !warpHist) handleDuplicate();
            break;
          case 'x':
            e.preventDefault();
            if (!skewHist && !perspectiveHist && !warpHist) {
              handleCopy();
              handleDelete();
            }
            break;
          case 'a':
            e.preventDefault();
            if (!skewHist && !perspectiveHist && !warpHist) {
              const allIds = printAreas.map((pa: any) => pa.id);
              if (allIds.length > 0) {
                useMockupEditorStore.setState({
                  selectedPrintAreaIds: allIds,
                  selectedPrintAreaId: allIds[0],
                  selectedNodeId: allIds[0],
                  isPrintAreaSelected: true,
                  selectedLayerType: 'print-area',
                  ...(useMockupEditorStore.getState().rightPanelMode === EditMode.BACKGROUND
                    ? { rightPanelMode: EditMode.PROPERTIES }
                    : {}),
                });
              }
            }
            break;
          // ── Undo / Redo ────────────────────────────────────────────────────
          case 'z':
            e.preventDefault();
            if (isRangeInput) target.blur();
            if (undoOverride) {
              if (shift) undoOverride.onRedo();
              else undoOverride.onUndo();
            } else if (skewHist) {
              if (shift) applySkewRedo();
              else applySkewUndo();
            } else if (perspectiveHist) {
              if (shift) applyPerspectiveRedo();
              else applyPerspectiveUndo();
            } else if (warpHist) {
              if (shift) applyWarpRedo();
              else applyWarpUndo();
            } else if (shift) useMockupEditorStore.getState().redo();
            else useMockupEditorStore.getState().undo();
            break;
          // ── Visibility & Lock ──────────────────────────────────────────────
          case 'h':
            if (shift && selectedPrintAreaId) {
              e.preventDefault();
              toggleVisibility(selectedPrintAreaId);
            }
            break;
          case 'l':
            if (shift && selectedPrintAreaId) {
              e.preventDefault();
              // Toggle locked trực tiếp để đảm bảo hoạt động ngay cả khi toggleLock hook lỗi
              const id = selectedPrintAreaId;
              const store: any = useMockupEditorStore.getState();
              if (store.toggleLock) {
                store.toggleLock(id);
              } else {
                store.setPrintAreas((prev: any) =>
                  prev.map((pa: any) => (pa.id === id ? { ...pa, locked: !pa.locked } : pa)),
                );
              }
            }
            break;
        }
        // ── Z-index (handle both ]/} and [/ { for Shift) ────────────────────
        if (selectedPrintAreaId && (e.key === ']' || e.key === '}')) {
          e.preventDefault();
          if (shift) bringToFront(selectedPrintAreaId);
          else useMockupEditorStore.getState().bringForward(selectedPrintAreaId);
          return;
        }
        if (selectedPrintAreaId && (e.key === '[' || e.key === '{')) {
          e.preventDefault();
          if (shift) sendToBack(selectedPrintAreaId);
          else useMockupEditorStore.getState().sendBackward(selectedPrintAreaId);
          return;
        }
        return;
      }

      // ── Shift+H / Shift+V : world-space flip via flipAction (same as panel) ─
      if (!meta && !e.altKey && shift && key === 'h' && selectedPrintAreaId) {
        e.preventDefault();
        useMockupEditorStore.setState({
          flipAction: { type: 'horizontal', timestamp: Date.now() },
        });
        return;
      }
      if (!meta && !e.altKey && shift && key === 'v' && selectedPrintAreaId) {
        e.preventDefault();
        useMockupEditorStore.setState({
          flipAction: { type: 'vertical', timestamp: Date.now() },
        });
        return;
      }

      // ── No modifier ────────────────────────────────────────────────────────
      if (!meta && !e.altKey && !shift && key === 'h') {
        e.preventDefault();
        useMockupEditorStore.setState({ activeTool: 'hand' });
        return;
      }
      if (!meta && !e.altKey && !shift && key === 'v') {
        e.preventDefault();
        useMockupEditorStore.setState({ activeTool: 'select' });
        return;
      }

      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          // Block delete during a transform session — handleDelete also
          // guards, but skip here too so the keypress is swallowed rather
          // than falling through to a browser default (e.g. back-nav).
          if (!skewHist && !perspectiveHist && !warpHist) handleDelete();
          break;
        case 'Escape':
          clearEditorSelection();
          break;
        case 'ArrowUp':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowRight':
          if (selectedPrintAreaId && !skewHist && !perspectiveHist && !warpHist) {
            e.preventDefault();
            const step = e.shiftKey ? 10 : 1;
            const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
            const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
            useMockupEditorStore
              .getState()
              .setPrintAreas((prev) =>
                prev.map((pa) =>
                  pa.id === selectedPrintAreaId
                    ? { ...pa, left: pa.left + dx, top: pa.top + dy }
                    : pa,
                ),
              );
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    zoom,
    selectedPrintAreaId,
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleDelete,
    bringToFront,
    sendToBack,
    toggleVisibility,
    applySkewUndo,
    applySkewRedo,
    applyPerspectiveUndo,
    applyPerspectiveRedo,
    applyWarpUndo,
    applyWarpRedo,
    isSkewMode,
    zoomToFit,
    isPerspectiveMode,
    isWarpMode,
    undoOverride,
    printAreas,
  ]);

  const handleToolClick = (type: ToolType) => {
    useMockupEditorStore.setState({ activeTool: type });

    if (type === 'hand' && selectedPrintAreaId) {
      const selectedPrintArea = printAreas.find((pa) => pa.id === selectedPrintAreaId);
      if (selectedPrintArea?.shape === 'polygon') {
        useMockupEditorStore.setState({ triggerPolygonEdit: Date.now() });
      }
    }
  };

  const handleUndo = () => {
    if (undoOverride) {
      undoOverride.onUndo();
      return;
    }
    if (isSkewMode) applySkewUndo();
    else if (isPerspectiveMode) applyPerspectiveUndo();
    else if (isWarpMode) applyWarpUndo();
    else useMockupEditorStore.getState().undo();
  };

  const handleRedo = () => {
    if (undoOverride) {
      undoOverride.onRedo();
      return;
    }
    if (isSkewMode) applySkewRedo();
    else if (isPerspectiveMode) applyPerspectiveRedo();
    else if (isWarpMode) applyWarpRedo();
    else useMockupEditorStore.getState().redo();
  };

  const isTransformMode = isSkewMode || isPerspectiveMode || isWarpMode;

  return (
    <CanvasToolbar
      activeTool={activeTool}
      canUndo={resolvedCanUndo}
      canRedo={resolvedCanRedo}
      hideToolButtons={isTransformMode}
      onSelectTool={handleToolClick}
      onUndo={handleUndo}
      onRedo={handleRedo}
      zoomPercent={zoom}
      onZoomChange={handleZoomChange}
      onZoomToFit={zoomToFit}
    />
  );
};
