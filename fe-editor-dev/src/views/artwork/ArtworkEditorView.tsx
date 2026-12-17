'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import debounce from 'lodash/debounce';
import { AnimatePresence } from 'motion/react';
import CanvasBottomBar, { type CanvasBottomBarItem } from '@/components/editor/CanvasBottomBar';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';
import { useStableCallback } from '@/hooks/useStableCallback';
import { EditorCanvasBody, EditorCanvasRoot } from '@/components/editor/EditorCanvasLayout';
import { CanvasToolbar } from '@/components/common/CanvasToolbar';
import { CANVAS_TOOLBAR_SLOT_ID } from '@/lib/artwork/canvasToolbarSlot';
import BrandLoader from '@/components/common/BrandLoader';
import ArtworkCanvasDots from '@/components/artwork/editor/canvas/ArtworkCanvasDots';
import ArtworkCanvasStage from '@/components/artwork/editor/canvas/ArtworkCanvasStage';
import ArtworkChromeLayer from '@/components/artwork/editor/canvas/ArtworkChromeLayer';
import { ViewportBoundsProvider } from '@/components/artwork/editor/canvas/ViewportBoundsContext';
import ArtworkLayerContextMenu from '@/components/artwork/editor/canvas/ArtworkLayerContextMenu';
import ArtworkLeftPanel from '@/components/artwork/editor/shell/leftPanel/ArtworkLeftPanel';
import ArtworkLeftToolPanels from '@/components/artwork/editor/shell/leftPanel/ArtworkLeftToolPanels';
import ManageObjectModal from '@/components/artwork/editor/panels/presets/object/ManageObjectModal';
import ObjectDragOverlay from '@/components/artwork/editor/canvas/canvasDrag/ObjectDragOverlay';
import AssetDragOverlay from '@/components/artwork/editor/canvas/canvasDrag/AssetDragOverlay';
import ArtworkRightPropertyPanels from '@/components/artwork/editor/panels/ArtworkRightPropertyPanels';
import ArtworkTopNavigation from '@/components/artwork/editor/shell/topBar/ArtworkTopNavigation';
import { useArtworkDocument } from '@/hooks/artwork/editor/useArtworkDocument';
import { useArtworkPatternAssetSync } from '@/hooks/artwork/editor/useArtworkPatternAssetSync';
import { useArtworkDraftAutoSave } from '@/hooks/artwork/editor/useArtworkDraftAutoSave';
import { useDraftRecovery } from '@/hooks/editor/useDraftRecovery';
import {
  ARTWORK_HAND_TOOL,
  DEFAULT_ARTWORK_CAMERA,
  INITIAL_ARTWORK_VIEWPORT_RECT,
} from '@/constants/artworkEditor.constants';
import { useArtworkCanvasToolbar } from '@/hooks/artwork/editor/useArtworkCanvasToolbar';
import { useArtworkCanvasStage } from '@/hooks/artwork/editor/useArtworkCanvasStage';
import { useArtworkKeyboardShortcuts } from '@/hooks/artwork/editor/useArtworkKeyboardShortcuts';
import {
  CANVAS_SURFACE_PROPS,
  useArtworkFileImport,
} from '@/hooks/artwork/editor/useArtworkFileImport';
import { useArtworkLayout } from '@/hooks/artwork/editor/useArtworkLayout';
import { useArtworkLayoutActions } from '@/hooks/artwork/editor/useArtworkLayoutActions';
import AddLayoutOnboardingPanel from '@/components/artwork/editor/onboarding/AddLayoutOnboardingPanel';
import SharedLayerOnboardingPanel from '@/components/artwork/editor/onboarding/SharedLayerOnboardingPanel';
import SharedLayerPanelTooltip from '@/components/artwork/editor/onboarding/SharedLayerPanelTooltip';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import { flipSelectedLayers } from '@/lib/artwork/flipSelectedLayers';
import { useArtworkResize } from '@/hooks/artwork/editor/useArtworkResize';
import { useArtworkLayoutPreview } from '@/hooks/artwork/editor/useArtworkLayoutPreview';
import { useArtworkSafeLayouts } from '@/hooks/artwork/editor/useArtworkSafeLayouts';
import { useArtworkTextPlacement } from '@/hooks/artwork/editor/useArtworkTextPlacement';
import { useArtworkCreateObject } from '@/hooks/artwork/editor/useArtworkCreateObject';
import { useArtworkPlaceObject } from '@/hooks/artwork/editor/useArtworkPlaceObject';
import { useArtworkPlaceImagePreset } from '@/hooks/artwork/editor/useArtworkPlaceImagePreset';
import { useArtworkPlaceVectorPreset } from '@/hooks/artwork/editor/useArtworkPlaceVectorPreset';
import { useArtworkEscapeHandler } from '@/hooks/artwork/editor/useArtworkEscapeHandler';
import { useBlockedDirections } from '@/hooks/artwork/editor/useBlockedDirections';
import { useArtworkSmartGuides } from '@/hooks/artwork/editor/useArtworkSmartGuides';
import { useArtworkLayoutMoveWithSnap } from '@/hooks/artwork/editor/useArtworkLayoutMoveWithSnap';
import { useArtworkMultiSelection } from '@/hooks/artwork/editor/useArtworkMultiSelection';
import { useSharedLayerActions } from '@/hooks/artwork/editor/useSharedLayerActions';
import { useSharedLayerOnboarding } from '@/hooks/artwork/editor/useSharedLayerOnboarding';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';
import { useMarqueeSelection } from '@/hooks/artwork/editor/useMarqueeSelection';
import {
  useArtworkEditorActions,
  useArtworkEditorClipboardState,
  useArtworkEditorLayoutState,
  useArtworkEditorStore,
  useArtworkEditorUndoState,
  useArtworkLayoutItems,
  useActivePageId,
  useArtworkScenegraph,
  type ArtworkCanvasTool,
} from '@/stores/artworkEditorStore';
import { useArtworkPageCameraFit } from '@/hooks/artwork/editor/useArtworkPageCameraFit';
import { useTextLayerActions } from '@/hooks/artwork/editor/useTextLayerActions';
import { useAssetChooserPanelSync } from '@/hooks/artwork/editor/useAssetChooserPanelSync';
import { useArtworkPanelState } from '@/hooks/artwork/editor/useArtworkPanelState';
import { useArtworkGroupEditContext } from '@/hooks/artwork/editor/useArtworkGroupEditContext';
import { useArtworkTitleEditing } from '@/hooks/artwork/editor/useArtworkTitleEditing';
import { useArtworkOutOfViewToast } from '@/hooks/artwork/editor/useArtworkOutOfViewToast';
import { useUnsavedChangesGuard } from '@/hooks/editor/useUnsavedChangesGuard';
import { useArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { useSharedLayerPickLayoutId } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import PersonalizeBackButton from '@/components/artwork/editor/toolbars/personalize/PersonalizeBackButton';
import {
  usePersonalizeCameraFocus,
  useSharedLayerPickCameraFocus,
} from '@/hooks/artwork/editor/usePersonalizeCameraFocus';

import { useBoardSelectionActions } from '@/hooks/artwork/editor/useBoardSelectionActions';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import { resolveSelectedLayerMode } from '@makeit-pod/core/artwork/commands/layerTree';
import { resolveInsertionTargetLayoutId } from '@makeit-pod/core/artwork/insertion/resolveInsertionTargetLayout';
import { stepZoomPercent } from '@/lib/artwork/zoomLadder';
import { resolveViewportCursor } from '@/utils/artworkEditor.util';
import { useSidebarStore } from '@/stores/sidebarStore';
import CommandPalette from '@/components/artwork/editor/CommandPalette';

type ArtworkDoc = ReturnType<typeof useArtworkDocument>;

interface ArtworkEditorViewProps {
  artworkId?: string;
}

/** Entry point — loads data first, then mounts the editor so viewport DOM exists immediately. */
export default function ArtworkEditorView({
  artworkId,
}: ArtworkEditorViewProps): React.ReactElement {
  return <ArtworkEditorViewLoader artworkId={artworkId} />;
}

function ArtworkEditorViewLoader({ artworkId }: ArtworkEditorViewProps): React.ReactElement {
  const setSidebarVisible = useSidebarStore((s) => s.setSidebarVisible);

  useEffect(() => {
    setSidebarVisible(false);
    return () => setSidebarVisible(true);
  }, [setSidebarVisible]);

  const artworkDoc = useArtworkDocument(artworkId);
  useArtworkPatternAssetSync();

  useDraftRecovery({
    pendingDraft: artworkDoc.pendingDraft,
    onRestore: artworkDoc.restoreDraft,
    onDiscard: artworkDoc.discardDraft,
  });

  const showLoader = useMinimumLoading(artworkDoc.isLoading || !!artworkDoc.pendingDraft, {
    fromMount: true,
  });

  if (showLoader) {
    return <BrandLoader label='Loading artwork' />;
  }

  return <ArtworkEditorViewInner artworkDoc={artworkDoc} />;
}

function ArtworkEditorViewInner({ artworkDoc }: { artworkDoc: ArtworkDoc }): React.ReactElement {
  const layoutItems = useArtworkLayoutItems();
  const { nodes, rootIds } = useArtworkScenegraph();
  const { activeLayoutId, selectedLayoutIds, selectedLayers, primarySelectedLayerId, activeTool } =
    useArtworkEditorLayoutState();
  const { canUndo, canRedo } = useArtworkEditorUndoState();
  const { canPasteLayer } = useArtworkEditorClipboardState();
  useArtworkDraftAutoSave(
    artworkDoc.numericId,
    artworkDoc.name,
    artworkDoc.dpi,
    artworkDoc.isDpiDirty,
  );
  useUnsavedChangesGuard(artworkDoc.dirty);
  const selectedLayerIds = useMemo(() => selectedLayers.map((layer) => layer.id), [selectedLayers]);

  // Dev-only debug hook: cho phép truy cập store từ DevTools Console (window.__artwork)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as unknown as Record<string, unknown>).__artwork = {
      store: useArtworkEditorStore,
      listLayoutSums: () =>
        useArtworkEditorStore.getState().layoutItems.map((l) => ({
          id: l.id,
          name: l.name,
          width: l.width,
          height: l.height,
          layerCount: (l.layers ?? []).length,
        })),
    };
  }, []);
  const [isLayerDragging, setIsLayerDragging] = useState(false);
  const placeholderToolbarRef = useRef<HTMLDivElement | null>(null);
  const dynamicToolbarRef = useRef<HTMLDivElement | null>(null);
  const {
    setActiveTool,
    setActiveLayoutId,
    setSelectedLayoutIds,
    clearSelection,
    reorderLayer,
    copyLayouts,
    pasteLayouts,
    toggleLayoutsHidden,
    toggleLayoutsLocked,
    resizeArtworkCanvas,
  } = useArtworkEditorActions();
  const { editingLayoutId, startEditTitle, renameTitle, cancelEditTitle } =
    useArtworkTitleEditing();

  const isHandToolActive = activeTool === ARTWORK_HAND_TOOL;
  const { viewportRef, setCamera, eventHandlers } = useArtworkLayout({
    defaultCamera: DEFAULT_ARTWORK_CAMERA,
    initialRect: INITIAL_ARTWORK_VIEWPORT_RECT,
    panOnBackgroundDrag: isHandToolActive,
  });
  const isPanning = useArtworkEditorStore((s) => s.isPanning);

  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 });
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const sync = () => {
      const { width, height } = el.getBoundingClientRect();
      setViewportSize((prev) =>
        prev.width !== width || prev.height !== height ? { width, height } : prev,
      );
    };
    sync();
    const debouncedSync = debounce(sync, 50);
    const ro = new ResizeObserver(debouncedSync);
    ro.observe(el);
    return () => {
      ro.disconnect();
      debouncedSync.cancel();
    };
  }, [viewportRef]);

  const { isPlacingText, beginTextPlacement, cancelTextPlacement, placeText } =
    useArtworkTextPlacement(viewportSize);

  const checkOutOfView = useArtworkOutOfViewToast(viewportSize);

  const safeLayoutItems = useArtworkSafeLayouts(layoutItems);
  const personalizeMode = useArtworkPersonalizeMode();
  const isPersonalizeMode = personalizeMode !== null;
  const sharedLayerPickLayoutId = useSharedLayerPickLayoutId();
  const isSharedLayerPick = sharedLayerPickLayoutId !== null;
  const isSelectOnlyMode = isPersonalizeMode || isSharedLayerPick;
  const focusedLayoutId = personalizeMode?.layoutId ?? sharedLayerPickLayoutId;
  const visibleLayoutItems = useMemo(
    () =>
      focusedLayoutId
        ? safeLayoutItems.filter((item) => item.id === focusedLayoutId)
        : safeLayoutItems,
    [safeLayoutItems, focusedLayoutId],
  );
  usePersonalizeCameraFocus(personalizeMode, viewportRef);
  useSharedLayerPickCameraFocus(sharedLayerPickLayoutId, viewportRef);
  // Board-only items — excludes the virtual canvas layout for UI concerns
  // (thumbnail strip, artwork dimensions, insertion target fallback).
  const boardLayoutItems = useMemo(
    () => safeLayoutItems.filter((item) => !item.isCanvas),
    [safeLayoutItems],
  );
  const artworkWidth = boardLayoutItems[0]?.width ?? 1000;
  const artworkHeight = boardLayoutItems[0]?.height ?? 1000;
  const blockedByBoard = useBlockedDirections(boardLayoutItems);

  const resolveInsertTargetBoard = useCallback(() => {
    const viewportEl = viewportRef.current;
    if (!viewportEl) return boardLayoutItems[0] ?? null;
    const rect = viewportEl.getBoundingClientRect();
    const camera = useArtworkEditorStore.getState().camera;
    const targetId = resolveInsertionTargetLayoutId({
      layouts: boardLayoutItems,
      camera,
      viewport: { width: rect.width, height: rect.height },
    });
    return boardLayoutItems.find((board) => board.id === targetId) ?? boardLayoutItems[0] ?? null;
  }, [boardLayoutItems, viewportRef]);

  const {
    dragStore: objectDragStore,
    placeAtCenter: placeObjectAtCenter,
    handleObjectPointerDown,
  } = useArtworkPlaceObject({
    viewportRef,
    safeLayoutItems: boardLayoutItems,
    resolveInsertTargetBoard,
  });

  const smartGuides = useArtworkSmartGuides();

  const { dragStore: imageDragStore, handleImagePointerDown } = useArtworkPlaceImagePreset({
    viewportRef,
    safeLayoutItems: boardLayoutItems,
    smartGuides,
    resolveInsertTargetBoard,
  });

  const { dragStore: vectorDragStore, handleVectorPointerDown } = useArtworkPlaceVectorPreset({
    viewportRef,
    safeLayoutItems: boardLayoutItems,
    smartGuides,
    resolveInsertTargetBoard,
  });

  const { pasteFiles } = useArtworkFileImport({
    viewportRef,
    boardLayoutItems,
    resolveInsertTargetBoard,
    viewportSize,
    isDisabled: isSelectOnlyMode,
  });

  const { byLayout: selectedByLayout } = useArtworkMultiSelection();

  const { zoomPercent, handleZoomChange, handleZoomToFit, handleZoomToSelection } =
    useArtworkCanvasToolbar({
      layoutItems: safeLayoutItems,
      setCamera,
      viewportRef,
      selectedLayoutIds,
      selectedByLayout,
    });

  const handleResize = useArtworkResize(resizeArtworkCanvas, handleZoomToFit);

  const activePageId = useActivePageId();
  useArtworkPageCameraFit(activePageId, handleZoomToFit);

  const { layoutPreview, previewLayout, clearLayoutPreview } =
    useArtworkLayoutPreview(boardLayoutItems);

  const {
    handleCreateLayout,
    handleDeleteSelectedLayouts,
    handleArrangeLayouts,
    handleDuplicateSelectedLayouts,
    handleUndo,
    handleRedo,
  } = useArtworkLayoutActions({
    viewportRef,
    setCamera,
    selectedLayoutIds,
    onAfterCreateLayout: clearLayoutPreview,
  });

  const handleBottomBarDelete = useCallback(
    (id: string) => handleDeleteSelectedLayouts([id]),
    [handleDeleteSelectedLayouts],
  );
  const handleBottomBarAdd = useCallback(() => handleCreateLayout(), [handleCreateLayout]);

  const isAddLayoutOnboardingOpen = useAddLayoutOnboardingStore((state) => state.isPanelOpen);
  useEffect(() => () => useAddLayoutOnboardingStore.setState({ isPanelOpen: false }), []);

  const {
    isPanelOpen: isSharedLayerOnboardingOpen,
    gotIt: sharedLayerOnboardingGotIt,
    dismissForSession: dismissSharedLayerOnboarding,
    createdTooltip: sharedLayerCreatedTooltip,
    onFirstShare: onFirstSharedLayer,
    dismissCreatedTooltip: dismissSharedLayerTooltip,
  } = useSharedLayerOnboarding();
  const sharedLayerTooltipLayerId = useMemo(() => {
    if (!sharedLayerCreatedTooltip) return null;
    const layout = safeLayoutItems.find((item) => item.id === sharedLayerCreatedTooltip.layoutId);
    const layer = layout?.layers
      ?.filter(isSelectableArtworkLayer)
      .find((item) => item.id === sharedLayerCreatedTooltip.layerId);
    return layer && isSharedLayer(layer) ? sharedLayerCreatedTooltip.layerId : null;
  }, [safeLayoutItems, sharedLayerCreatedTooltip]);

  const canvasStage = useArtworkCanvasStage(
    safeLayoutItems,
    selectedLayerIds,
    primarySelectedLayerId,
    placeholderToolbarRef,
    dynamicToolbarRef,
    checkOutOfView,
  );

  const groupEditContext = useArtworkGroupEditContext();

  const marqueeOverlayRef = useRef<HTMLDivElement | null>(null);

  const { handleViewportPointerDown, handleViewportPointerMove, stopViewportInteractions } =
    useMarqueeSelection({
      viewportRef,
      stageRef: canvasStage.stageRef,
      eventHandlers,
      isDisabled: isHandToolActive || isPlacingText || isSelectOnlyMode,
      safeLayoutItems,
      setSelectedLayoutIds,
      clearSelection,
      overlayRef: marqueeOverlayRef,
      suppressNextBoardClickRef: canvasStage.suppressNextBoardClickRef,
    });

  const viewportCursor = resolveViewportCursor(isPlacingText, isHandToolActive, isPanning);

  useEffect(() => {
    if (!isLayerDragging) {
      canvasStage.resetLayerDragToolbarDeltas();
    }
  }, [isLayerDragging, canvasStage.resetLayerDragToolbarDeltas]);

  const { handleBoardSelect, handleBoardClick, handleMoveLayout } = useBoardSelectionActions({
    selectedLayoutIds,
  });

  const handleMoveLayoutWithSnap = useArtworkLayoutMoveWithSnap(handleMoveLayout, smartGuides);

  // Clear guides when the layer drag ends. `smartGuides` as a whole changes
  // identity whenever guide lines are set, so depending on it here would wipe
  // out board-drag guides the frame after they appear — depend on the stable
  // `clearGuides` function instead.
  const { clearGuides: clearSmartGuides } = smartGuides;
  useEffect(() => {
    if (!isLayerDragging) clearSmartGuides();
  }, [isLayerDragging, clearSmartGuides]);

  const stageBoardCallbacks = useMemo(
    () => ({
      onSelectBoard: (id: string, shiftKey: boolean) => {
        if (isSelectOnlyMode) return;
        handleBoardSelect(id, { shiftKey, type: 'mousedown' });
      },
      onClickBoard: (id: string, shiftKey: boolean) => {
        if (isSelectOnlyMode) return;
        handleBoardClick(id, { shiftKey, type: 'click' });
      },
      onDoubleClickBoard: (id: string) => {
        if (isSelectOnlyMode) return;
        handleBoardSelect(id, { shiftKey: false, type: 'dblclick' });
      },
      onPlaceText: placeText,
      onMoveLayout: handleMoveLayoutWithSnap,
      // Board drags never toggle `isLayerDragging`, so they bypass the clear
      // effect above — clear here so smart-guide hold state can't leak into
      // the next drag session (a stale hold can snap a board to an old guide).
      onBoardDragEnd: clearSmartGuides,
    }),
    [
      isSelectOnlyMode,
      handleBoardSelect,
      handleBoardClick,
      placeText,
      handleMoveLayoutWithSnap,
      clearSmartGuides,
    ],
  );

  const stageSelection = useMemo(
    () => ({
      selectedLayoutIds,
      selectedLayerIds,
      optimisticSelectedLayerId: canvasStage.optimisticSelectedLayerId,
      isMultiSelection: canvasStage.isMultiSelection,
      multiSelectedLayersByLayout: canvasStage.multiSelectedLayersByLayout,
    }),
    [
      selectedLayoutIds,
      selectedLayerIds,
      canvasStage.optimisticSelectedLayerId,
      canvasStage.isMultiSelection,
      canvasStage.multiSelectedLayersByLayout,
    ],
  );

  const {
    handleSelectText,
    handleMoveText,
    handleDeleteSelectedLayer,
    handleCopySelectedLayer,
    handlePasteSelectedLayer,
    handleDuplicateSelectedLayer,
  } = useTextLayerActions();

  const { activePanel, togglePanel, closePanel, openPanel } = useArtworkPanelState({
    cancelTextPlacement,
  });
  useAssetChooserPanelSync(activePanel, openPanel, closePanel);
  useEffect(() => {
    if (isSharedLayerPick) closePanel();
  }, [isSharedLayerPick, closePanel]);

  const PANEL_TO_TOOL_LABEL: Record<string, string> = {
    text: 'Text',
    image: 'Image',
    vector: 'Vector',
    element: 'More',
    object: 'Object',
    layer: 'Layer',
  };
  const activeToolLabel = activePanel ? PANEL_TO_TOOL_LABEL[activePanel] : null;

  const [isManageObjectOpen, setIsManageObjectOpen] = useState(false);
  const openManageObject = useCallback(() => setIsManageObjectOpen(true), []);
  const closeManageObject = useCallback(() => setIsManageObjectOpen(false), []);

  const {
    hasSelection: hasLayerSelection,
    canGroupSelection,
    canUngroupSelection,
    isObjectSelection,
    selectionBounds: createObjectSelectionBounds,
    selectedObjectLayer: createObjectSelectedLayer,
    createFromSelection,
    groupSelection,
    ungroupSelection,
  } = useArtworkCreateObject({ openObjectPanel: () => openPanel('object') });
  const { shareLayers, detachLayers, pickLayerForShare } = useSharedLayerActions({
    openPanel,
    onFirstShare: onFirstSharedLayer,
  });
  const exitSharedLayerPick = useArtworkEditorStore((s) => s.exitSharedLayerPick);
  const handleSelectTextOrPick = useCallback<typeof handleSelectText>(
    (layoutId, layerId, mode, isShift) => {
      if (pickLayerForShare(layoutId, layerId, mode)) return;
      handleSelectText(layoutId, layerId, mode, isShift);
    },
    [pickLayerForShare, handleSelectText],
  );
  const stageLayerCallbacks = useMemo(
    () => ({
      onSelectText: handleSelectTextOrPick,
      onMoveText: handleMoveText,
      onLayerDragStateChange: setIsLayerDragging,
      onOptimisticSelect: canvasStage.setOptimisticSelectedLayerId,
      computeLayerSnapInLayout: smartGuides.computeLayerSnapInLayout,
    }),
    [
      handleSelectTextOrPick,
      handleMoveText,
      canvasStage.setOptimisticSelectedLayerId,
      smartGuides.computeLayerSnapInLayout,
    ],
  );

  const handleEscapeBase = useArtworkEscapeHandler({
    groupEditContext,
    activeLayoutId,
    hasLayerSelection,
    clearSelection,
  });
  const handleEscape = useCallback(() => {
    if (isSharedLayerPick) {
      exitSharedLayerPick();
      return true;
    }
    return handleEscapeBase();
  }, [isSharedLayerPick, exitSharedLayerPick, handleEscapeBase]);

  const handleSelectAll = useCallback(() => {
    const store = useArtworkEditorStore.getState();
    if (store.selectedLayers.length === 0) {
      if (boardLayoutItems.length === 0) return;
      store.setSelectedLayoutIds(
        boardLayoutItems.map((board) => board.id),
        boardLayoutItems[0].id,
      );
      return;
    }
    const owners = safeLayoutItems.filter((layout) => {
      const layers = (layout.layers ?? []).filter(isSelectableArtworkLayer);
      return store.selectedLayers.some((selected) => findNodeContext(layers, selected.id) !== null);
    });
    if (owners.length !== 1) return;
    if (store.selectedLayoutIds.some((id) => id !== owners[0].id)) return;
    const siblings = (owners[0].layers ?? [])
      .filter(isSelectableArtworkLayer)
      .filter((layer) => !isNodeHidden(layer) && !isNodeLocked(layer))
      .map((layer) => ({
        id: String(layer.id),
        mode: resolveSelectedLayerMode(artworkLayerSet, layer),
      }));
    if (siblings.length > 0) store.setLayerSelection(siblings, [owners[0].id]);
  }, [boardLayoutItems, safeLayoutItems]);

  const handleMoveSelectedLayers = useCallback(
    (dx: number, dy: number) => {
      const store = useArtworkEditorStore.getState();
      const targetIds = primarySelectedLayerId ? [primarySelectedLayerId] : selectedLayerIds;
      if (targetIds.length === 0) return;
      for (const layerId of targetIds) {
        for (const layout of boardLayoutItems) {
          const findLayer = (layers: any[]): any | null => {
            for (const l of layers ?? []) {
              if (String((l as any).id) === layerId) return l;
              if ((l as any).layers) {
                const nested = findLayer((l as any).layers);
                if (nested) return nested;
              }
            }
            return null;
          };
          const layer = findLayer((layout.layers ?? []) as any[]);
          if (layer) {
            const curX = (layer as any).x ?? (layer as any).xCoordinate ?? 0;
            const curY = (layer as any).y ?? (layer as any).yCoordinate ?? 0;
            const newX = curX + dx;
            const newY = curY + dy;
            store.moveLayer(layout.id, layerId, newX, newY);
            break;
          }
        }
      }
    },
    [primarySelectedLayerId, selectedLayerIds, boardLayoutItems],
  );

  const handleFlipHorizontal = useCallback(() => flipSelectedLayers('flipX'), []);

  const handleFlipVertical = useCallback(() => flipSelectedLayers('flipY'), []);

  const handleBringForward = useCallback(() => {
    if (!primarySelectedLayerId) return;
    for (const layout of boardLayoutItems) {
      if ((layout.layers ?? []).some((l: any) => String(l.id) === primarySelectedLayerId)) {
        reorderLayer(layout.id, primarySelectedLayerId, 'forward');
        break;
      }
    }
  }, [primarySelectedLayerId, boardLayoutItems, reorderLayer]);

  const handleSendBackward = useCallback(() => {
    if (!primarySelectedLayerId) return;
    for (const layout of boardLayoutItems) {
      if ((layout.layers ?? []).some((l: any) => String(l.id) === primarySelectedLayerId)) {
        reorderLayer(layout.id, primarySelectedLayerId, 'backward');
        break;
      }
    }
  }, [primarySelectedLayerId, boardLayoutItems, reorderLayer]);

  const handleBringToFront = useCallback(() => {
    if (!primarySelectedLayerId) return;
    for (const layout of boardLayoutItems) {
      if ((layout.layers ?? []).some((l: any) => String(l.id) === primarySelectedLayerId)) {
        reorderLayer(layout.id, primarySelectedLayerId, 'front');
        break;
      }
    }
  }, [primarySelectedLayerId, boardLayoutItems, reorderLayer]);

  const handleSendToBack = useCallback(() => {
    if (!primarySelectedLayerId) return;
    for (const layout of boardLayoutItems) {
      if ((layout.layers ?? []).some((l: any) => String(l.id) === primarySelectedLayerId)) {
        reorderLayer(layout.id, primarySelectedLayerId, 'back');
        break;
      }
    }
  }, [primarySelectedLayerId, boardLayoutItems, reorderLayer]);

  const handleToggleLayerLocked = useCallback(
    (layerId: string) => {
      for (const layout of boardLayoutItems) {
        const findLayer = (layers: any[]): any | null => {
          for (const l of layers ?? []) {
            if (String((l as any).id) === layerId) return l;
            if ((l as any).layers) {
              const nested = findLayer((l as any).layers);
              if (nested) return nested;
            }
          }
          return null;
        };
        const layer = findLayer((layout.layers ?? []) as any[]);
        if (layer) {
          useArtworkEditorStore.getState().toggleLayerLocked(layout.id, layerId);
          break;
        }
      }
    },
    [boardLayoutItems],
  );

  useArtworkKeyboardShortcuts({
    activeLayoutId,
    selectedLayoutIds,
    selectedLayerId: primarySelectedLayerId,
    selectedLayerIds,
    hasLayerClipboard: canPasteLayer,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onDuplicate: handleDuplicateSelectedLayouts,
    onDuplicateLayer: handleDuplicateSelectedLayer,
    onDelete: handleDeleteSelectedLayouts,
    onDeleteLayer: handleDeleteSelectedLayer,
    onCopy: copyLayouts,
    onCopyLayer: handleCopySelectedLayer,
    onPaste: pasteLayouts,
    onPasteLayer: handlePasteSelectedLayer,
    onPasteFiles: pasteFiles,
    onToggleHidden: toggleLayoutsHidden,
    onToggleLocked: toggleLayoutsLocked,
    onToggleLayerLocked: handleToggleLayerLocked,
    onActivateTextTool: beginTextPlacement,
    onSelectTool: (tool) => {
      cancelTextPlacement();
      setActiveTool(tool as ArtworkCanvasTool);
    },
    onZoomIn: () => handleZoomChange(stepZoomPercent(zoomPercent, 1)),
    onZoomOut: () => handleZoomChange(stepZoomPercent(zoomPercent, -1)),
    onZoomTo100: () => handleZoomChange(100),
    onZoomToFit: handleZoomToFit,
    onZoomToSelection: handleZoomToSelection,
    onSelectAll: handleSelectAll,
    onMoveSelectedLayers: handleMoveSelectedLayers,
    onGroup: groupSelection,
    onUngroup: ungroupSelection,
    onBringForward: handleBringForward,
    onSendBackward: handleSendBackward,
    onBringToFront: handleBringToFront,
    onSendToBack: handleSendToBack,
    onFlipHorizontal: handleFlipHorizontal,
    onFlipVertical: handleFlipVertical,
    onEscape: handleEscape,
    isPersonalizeMode: isSelectOnlyMode,
  });

  const activeBoardId = canvasStage.activeBoard?.id ?? activeLayoutId;

  // The shell (top bar, tool panels, bottom bars) does not change with the layers, but this
  // view re-renders on every layer edit: stable handlers let its memoized parts skip it.
  const onSaveArtwork = useStableCallback(artworkDoc.save);
  const onSaveArtworkSilently = useStableCallback(artworkDoc.saveSilently);
  const onResizeArtwork = useStableCallback(handleResize);
  const onToggleToolPanel = useStableCallback((label: string) => {
    if (isSharedLayerPick) exitSharedLayerPick();
    togglePanel(label);
  });
  const onCloseToolPanel = useStableCallback(closePanel);
  const onExitSharedLayerPick = useStableCallback(exitSharedLayerPick);
  const onCreateSharedLayers = useStableCallback((layerIds: string[], layoutId: string) =>
    shareLayers(layerIds, layoutId),
  );
  const onSelectObject = useStableCallback(placeObjectAtCenter);
  const onObjectPointerDown = useStableCallback(handleObjectPointerDown);
  const onImagePointerDown = useStableCallback(handleImagePointerDown);
  const onVectorPointerDown = useStableCallback(handleVectorPointerDown);
  const onResolveInsertTargetBoard = useStableCallback(resolveInsertTargetBoard);
  const onCancelTextPlacement = useStableCallback(cancelTextPlacement);
  const onBeginTextPlacement = useStableCallback(beginTextPlacement);
  const onSelectCanvasTool = useStableCallback((tool: 'select' | 'hand') => {
    cancelTextPlacement();
    setActiveTool(tool);
  });
  const onUndo = useStableCallback(handleUndo);
  const onRedo = useStableCallback(handleRedo);
  const onZoomChange = useStableCallback(handleZoomChange);
  const onZoomToFit = useStableCallback(handleZoomToFit);
  const onDeleteBottomBarItem = useStableCallback(handleBottomBarDelete);
  const onAddBottomBarItem = useStableCallback(handleBottomBarAdd);
  // The bottom bar shows each board's name: a new list only when one of those changes.
  const bottomBarKey = boardLayoutItems
    .map((item) => `${item.id}\u0000${item.name}`)
    .join('\u0001');
  const bottomBarItemsRef = useRef<{ key: string; items: CanvasBottomBarItem[] } | null>(null);
  if (bottomBarItemsRef.current?.key !== bottomBarKey) {
    bottomBarItemsRef.current = {
      key: bottomBarKey,
      items: boardLayoutItems.map((item) => ({ id: item.id, name: item.name })),
    };
  }
  const bottomBarItems = bottomBarItemsRef.current.items;

  return (
    <EditorCanvasRoot className='relative w-screen bg-(--background-common-canvas) text-(--content-neutral-strong)'>
      <ArtworkTopNavigation
        name={artworkDoc.name}
        onNameChange={artworkDoc.setName}
        artworkDpi={artworkDoc.dpi}
        onDpiChange={artworkDoc.setDpi}
        onSave={onSaveArtwork}
        artworkWidth={artworkWidth}
        artworkHeight={artworkHeight}
        isSaving={artworkDoc.isSaving}
        isSaveDisabled={!artworkDoc.dirty || !artworkDoc.name.trim()}
        onResize={onResizeArtwork}
        artworkId={artworkDoc.numericId}
        saveSilently={onSaveArtworkSilently}
      />

      <EditorCanvasBody
        ref={viewportRef}
        mode='overlay'
        style={{ cursor: viewportCursor, overscrollBehavior: 'contain', touchAction: 'none' }}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={stopViewportInteractions}
        onPointerCancel={stopViewportInteractions}
      >
        <ArtworkCanvasDots />
        <ViewportBoundsProvider viewportRef={viewportRef}>
          <div className='absolute inset-0' style={{ zIndex: 0 }} {...CANVAS_SURFACE_PROPS}>
            <ArtworkCanvasStage
              layouts={visibleLayoutItems}
              nodes={nodes}
              rootIds={rootIds}
              viewportSize={viewportSize}
              stageRef={canvasStage.stageRef}
              selection={stageSelection}
              groupEditContext={groupEditContext}
              rotateIcon={canvasStage.rotateIcon}
              suppressNextBoardClickRef={canvasStage.suppressNextBoardClickRef}
              textEditing={canvasStage.textEditing}
              caretIndex={canvasStage.textEditing.caretIndex}
              selectionEnd={canvasStage.textEditing.selectionEnd}
              layerDrag={canvasStage.layerDrag}
              activeLayoutId={activeBoardId}
              isTextPlacementActive={isPlacingText}
              boardCallbacks={stageBoardCallbacks}
              layerCallbacks={stageLayerCallbacks}
              guides={smartGuides.guides}
              spacingGuides={smartGuides.spacingGuides}
              overlayLayerRef={canvasStage.overlayLayerRef}
            />
          </div>

          <ArtworkChromeLayer
            safeLayoutItems={visibleLayoutItems}
            personalizeMode={personalizeMode}
            isSharedLayerPick={isSharedLayerPick}
            activeLayoutId={activeLayoutId}
            selectedLayoutIds={selectedLayoutIds}
            selectedLayerIds={selectedLayerIds}
            blockedByBoard={blockedByBoard}
            editingLayoutId={editingLayoutId}
            viewportCursor={viewportCursor}
            activeBoardId={activeBoardId}
            isLayerDragging={isLayerDragging}
            hasLayerSelection={hasLayerSelection && !groupEditContext.isChildSelection}
            canGroupSelection={canGroupSelection}
            canUngroupSelection={canUngroupSelection}
            isObjectSelection={isObjectSelection}
            createObjectSelectionBounds={createObjectSelectionBounds}
            createObjectSelectedLayer={createObjectSelectedLayer}
            createFromSelection={createFromSelection}
            groupSelection={groupSelection}
            ungroupSelection={ungroupSelection}
            handleDuplicateSelectedLayer={handleDuplicateSelectedLayer}
            handleCopySelectedLayer={handleCopySelectedLayer}
            handlePasteSelectedLayer={handlePasteSelectedLayer}
            canPasteLayer={canPasteLayer}
            handleDeleteSelectedLayer={handleDeleteSelectedLayer}
            handleShareLayers={shareLayers}
            handleDetachLayers={detachLayers}
            primarySelectedLayerId={primarySelectedLayerId}
            reorderLayer={reorderLayer}
            startEditTitle={startEditTitle}
            renameTitle={renameTitle}
            cancelEditTitle={cancelEditTitle}
            handleMoveLayout={handleMoveLayout}
            handleCreateLayout={handleCreateLayout}
            handleDeleteSelectedLayouts={handleDeleteSelectedLayouts}
            handleArrangeLayouts={handleArrangeLayouts}
            handleDuplicateSelectedLayouts={handleDuplicateSelectedLayouts}
            previewLayout={previewLayout}
            clearLayoutPreview={clearLayoutPreview}
            handleBoardClick={handleBoardClick}
            handleBoardSelect={handleBoardSelect}
            layoutPreview={layoutPreview}
            objectDragStore={objectDragStore}
            imageDragStore={imageDragStore}
            vectorDragStore={vectorDragStore}
            textEditing={canvasStage.textEditing}
            meshWarp={canvasStage.meshWarp}
            toolbarRef={canvasStage.toolbarRef}
            objectToolbarRef={canvasStage.objectToolbarRef}
            placeholderToolbarRef={placeholderToolbarRef}
            dynamicToolbarRef={dynamicToolbarRef}
            optimisticSelectedLayerId={canvasStage.optimisticSelectedLayerId}
            marqueeOverlayRef={marqueeOverlayRef}
          />
          <ArtworkLayerContextMenu />
          {!isPersonalizeMode && (
            <ArtworkLeftPanel activeToolLabel={activeToolLabel} onToolSelect={onToggleToolPanel} />
          )}
          {!isPersonalizeMode && (
            <ArtworkLeftToolPanels
              activePanel={activePanel}
              onClosePanel={onCloseToolPanel}
              sharedLayerPickLayoutId={sharedLayerPickLayoutId}
              onExitSharedLayerPick={onExitSharedLayerPick}
              onCreateSharedLayers={onCreateSharedLayers}
              onManageObjects={openManageObject}
              onSelectObject={onSelectObject}
              onObjectPointerDown={onObjectPointerDown}
              onImagePointerDown={onImagePointerDown}
              onVectorPointerDown={onVectorPointerDown}
              resolveInsertTargetBoard={onResolveInsertTargetBoard}
              viewportSize={viewportSize}
              cancelTextPlacement={onCancelTextPlacement}
              beginTextPlacement={onBeginTextPlacement}
            />
          )}
          {/* Mounted only while open so its library queries don't run on editor load. */}
          {isManageObjectOpen && <ManageObjectModal isOpen onClose={closeManageObject} />}
          <ArtworkRightPropertyPanels />
        </ViewportBoundsProvider>
      </EditorCanvasBody>

      <ObjectDragOverlay store={objectDragStore} />
      <AssetDragOverlay store={imageDragStore} />
      <AssetDragOverlay store={vectorDragStore} />
      <CommandPalette />

      <CanvasBottomBar
        items={bottomBarItems}
        activeItemId={activeLayoutId}
        maxWidth={500}
        hidden={isSelectOnlyMode}
        className='absolute bottom-24 left-1/2 z-30 -translate-x-1/2 mt-0!'
        gradientColorClassName='from-(--background-common-canvas)'
        onSelect={setActiveLayoutId}
        onDelete={onDeleteBottomBarItem}
        onAdd={onAddBottomBarItem}
      />

      {isPersonalizeMode && <PersonalizeBackButton />}

      <AnimatePresence>
        {isSharedLayerOnboardingOpen && (
          <SharedLayerOnboardingPanel
            key='shared-layer-onboarding'
            onGotIt={sharedLayerOnboardingGotIt}
            onDismissForSession={dismissSharedLayerOnboarding}
          />
        )}
        {isAddLayoutOnboardingOpen && <AddLayoutOnboardingPanel key='add-layout-onboarding' />}
      </AnimatePresence>
      {sharedLayerTooltipLayerId && (
        <SharedLayerPanelTooltip
          layerId={sharedLayerTooltipLayerId}
          onDismiss={dismissSharedLayerTooltip}
        />
      )}

      <div
        className='absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2'
        data-panel
      >
        <div id={CANVAS_TOOLBAR_SLOT_ID} className='empty:hidden' />
        <CanvasToolbar
          className='translate-y-1'
          activeTool={isHandToolActive ? 'hand' : 'select'}
          canUndo={canUndo && !isSelectOnlyMode}
          canRedo={canRedo && !isSelectOnlyMode}
          onSelectTool={onSelectCanvasTool}
          onUndo={onUndo}
          onRedo={onRedo}
          zoomPercent={zoomPercent}
          onZoomChange={onZoomChange}
          onZoomToFit={onZoomToFit}
        />
      </div>
    </EditorCanvasRoot>
  );
}
