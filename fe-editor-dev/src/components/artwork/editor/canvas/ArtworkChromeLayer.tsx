'use client';

import type React from 'react';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import ArtworkBoardCard from '@/components/artwork/editor/canvas/ArtworkBoardCard';
import ArtworkCanvasOverlays from '@/components/artwork/editor/canvas/ArtworkCanvasOverlays';
import ArtworkSelectionToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkSelectionToolbar';
import CanvasDropGuideLayer from '@/components/artwork/editor/canvas/canvasDrag/CanvasDropGuideLayer';
import ObjectSelectionToolbar from '@/components/artwork/editor/toolbars/object/ObjectSelectionToolbar';
import ImageLayerToolbarRenderer from '@/components/artwork/editor/toolbars/image/ImageLayerToolbarRenderer';
import VectorLayerToolbarRenderer from '@/components/artwork/editor/toolbars/vector/VectorLayerToolbarRenderer';
import PersonalizeLayerSwitcher from '@/components/artwork/editor/toolbars/personalize/PersonalizeLayerSwitcher';
import type { LayerToolbarProps } from '@/components/artwork/editor/layers/layerUI';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { ArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import {
  computeRotatedAabbRect,
  useFloatingToolbarAnchor,
} from '@/hooks/artwork/editor/useFloatingToolbarAnchor';
import { computeToolbarLayerBounds } from '@makeit-pod/core/artwork/queries/selectionBounds';
import {
  artworkTextWarps,
  isSelectableArtworkLayer,
  isShareableArtworkLayer,
} from '@/lib/artwork/layerSet';
import { isSharedLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import type { RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import type { useArtworkTextEditing } from '@/hooks/artwork/editor/useArtworkTextEditing';
import type { useArtworkMeshWarp } from '@/hooks/artwork/editor/useArtworkMeshWarp';
import type { BoardSelectEvent } from '@/hooks/artwork/editor/useBoardSelectionActions';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import {
  useArtworkEditorStore,
  useSettledCameraZoom,
  type ArtworkLayoutDirection,
} from '@/stores/artworkEditorStore';
import type { CanvasDragStore } from '@/hooks/artwork/editor/useCanvasDragPlacement';
import { CANVAS_SURFACE_PROPS } from '@/hooks/artwork/editor/useArtworkFileImport';
import type { ArtworkObjectItem } from '@/stores/artwork/objectStore';
import {
  SELECTION_OVERLAY_BORDER_COLOR,
  SELECTION_OVERLAY_FILL_COLOR,
} from '@/constants/artworkEditor.constants';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { isBoardSelectionHighlighted } from '@/utils/artworkEditor.util';
import { nonScaleFillStyle } from '@/components/artwork/editor/chrome/canvasUtils';

const EMPTY_DIRECTION_SET = new Set<ArtworkLayoutDirection>();
const dragItemSrc = (item: { src: string }) => item.src;

/**
 * Boards that get an overlay card (title bar, edge controls, selection chrome)
 * on the canvas. Hidden boards are fully invisible on canvas — like hidden
 * layers — and stay manageable from the layers panel only.
 */
export function getBoardCardLayouts(layouts: ArtworkLayoutItem[]): ArtworkLayoutItem[] {
  return layouts.filter((board) => !board.isCanvas && !board.hidden);
}

export type ChromeLayerLayoutProps = {
  safeLayoutItems: ArtworkLayoutItem[];
  activeLayoutId: string;
  selectedLayoutIds: string[];
  selectedLayerIds: string[];
  blockedByBoard: Map<string, Set<ArtworkLayoutDirection>>;
  editingLayoutId: string | null;
  activeBoardId: string;
};

export type ChromeLayerLayerProps = {
  isLayerDragging: boolean;
  hasLayerSelection: boolean;
  canGroupSelection: boolean;
  canUngroupSelection: boolean;
  isObjectSelection: boolean;
  primarySelectedLayerId: string | null;
  createFromSelection: (name: string) => Promise<boolean>;
  groupSelection: () => void;
  ungroupSelection: () => void;
  handleDuplicateSelectedLayer: () => void;
  handleCopySelectedLayer: () => void;
  handlePasteSelectedLayer: () => void;
  canPasteLayer: boolean;
  handleDeleteSelectedLayer: () => void;
  handleShareLayers: (layerIds: readonly string[]) => void;
  handleDetachLayers: (layerIds: readonly string[]) => void;
  reorderLayer: (
    layoutId: string,
    layerId: string,
    position: 'front' | 'forward' | 'backward' | 'back',
  ) => void;
};

export type ChromeLayerBoardActions = {
  handleBoardClick: (layoutId: string, event: BoardSelectEvent) => void;
  handleBoardSelect: (layoutId: string, event: BoardSelectEvent) => void;
  handleMoveLayout: (layoutId: string, x: number, y: number) => void;
  handleCreateLayout: (sourceLayoutId?: string, direction?: ArtworkLayoutDirection) => void;
  handleDeleteSelectedLayouts: (ids: string[]) => void;
  handleArrangeLayouts: (mode: 'horizontal' | 'vertical' | 'grid') => void;
  handleDuplicateSelectedLayouts: (ids: string[]) => void;
  startEditTitle: (layoutId: string) => void;
  renameTitle: (layoutId: string, name: string) => void;
  cancelEditTitle: () => void;
};

export type ChromeLayerPreview = {
  previewLayout: (board: ArtworkLayoutItem, direction: ArtworkLayoutDirection) => void;
  clearLayoutPreview: () => void;
  layoutPreview: React.ComponentProps<typeof ArtworkCanvasOverlays>['layoutPreview'];
};

export type ChromeLayerObjectCreation = {
  createObjectSelectionBounds: RotatedRect | null;
  createObjectSelectedLayer: ArtworkObjectLayer | null;
  objectDragStore: CanvasDragStore<ArtworkObjectItem>;
  imageDragStore?: CanvasDragStore<{ src: string }> | null;
  vectorDragStore?: CanvasDragStore<{ src: string }> | null;
};

export type ChromeLayerCanvas = {
  personalizeMode: ArtworkPersonalizeMode | null;
  isSharedLayerPick: boolean;
  viewportCursor: string;
  textEditing: ReturnType<typeof useArtworkTextEditing>;
  meshWarp: ReturnType<typeof useArtworkMeshWarp>;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  objectToolbarRef: React.RefObject<HTMLDivElement | null>;
  placeholderToolbarRef: React.RefObject<HTMLDivElement | null>;
  dynamicToolbarRef: React.RefObject<HTMLDivElement | null>;
  optimisticSelectedLayerId: string | null;
  marqueeOverlayRef: React.RefObject<HTMLDivElement | null>;
};

type ArtworkChromeLayerProps = ChromeLayerLayoutProps &
  ChromeLayerLayerProps &
  ChromeLayerBoardActions &
  ChromeLayerPreview &
  ChromeLayerObjectCreation &
  ChromeLayerCanvas;

export default memo(function ArtworkChromeLayer(props: ArtworkChromeLayerProps) {
  // Keep the settled zoom as a React subscription — zoom changes handle sizes
  // and board-card geometry, so a re-render is intentional on zoom. It holds
  // still during a programmatic camera animation (the transform below follows
  // the live camera), so the chrome re-renders once when it ends.
  const cameraZoom = useSettledCameraZoom();
  // Drive camera.x/y through an imperative subscribe + ref so panning does NOT
  // re-render this entire HTML chrome subtree (board cards, edge controls,
  // toolbars, selection chrome). Only the transform string is updated.
  const cameraTransformRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = cameraTransformRef.current;
    if (!el) return;
    const apply = (x: number, y: number, zoom: number) => {
      el.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    };
    // Set initial transform from current store state.
    const cam0 = useArtworkEditorStore.getState().camera;
    apply(cam0.x, cam0.y, cam0.zoom);
    // Subscribe to ALL state changes but only react when camera moves. This
    // fires on pan (x/y) and zoom. Pan updates only the transform string (no
    // React reconciliation). A settled zoom change also updates the
    // `cameraZoom` subscription above which re-renders — but the imperative
    // transform keeps the DOM in sync immediately, before the re-render commits.
    let lastCam = cam0;
    const unsub = useArtworkEditorStore.subscribe((state) => {
      const cam = state.camera;
      if (cam.x !== lastCam.x || cam.y !== lastCam.y || cam.zoom !== lastCam.zoom) {
        lastCam = cam;
        apply(cam.x, cam.y, cam.zoom);
      }
    });
    return unsub;
  }, []);
  // Include the current camera in every render so the chrome is positioned
  // correctly before the imperative subscribe effect runs, and so a re-render
  // during a camera animation (settled zoom lags behind) never snaps the
  // imperative transform back.
  const liveCamera = useArtworkEditorStore.getState().camera;
  const cameraTransform = `translate(${liveCamera.x}px, ${liveCamera.y}px) scale(${liveCamera.zoom})`;

  const {
    safeLayoutItems,
    activeLayoutId,
    selectedLayoutIds,
    selectedLayerIds,
    blockedByBoard,
    editingLayoutId,
    activeBoardId,
    isLayerDragging,
    hasLayerSelection,
    canGroupSelection,
    canUngroupSelection,
    isObjectSelection,
    primarySelectedLayerId,
    createFromSelection,
    groupSelection,
    ungroupSelection,
    handleDuplicateSelectedLayer,
    handleCopySelectedLayer,
    handlePasteSelectedLayer,
    canPasteLayer,
    handleDeleteSelectedLayer,
    handleShareLayers,
    handleDetachLayers,
    reorderLayer,
    handleBoardClick,
    handleBoardSelect,
    handleMoveLayout,
    handleCreateLayout,
    handleDeleteSelectedLayouts,
    handleArrangeLayouts,
    handleDuplicateSelectedLayouts,
    startEditTitle,
    renameTitle,
    cancelEditTitle,
    previewLayout,
    clearLayoutPreview,
    layoutPreview,
    objectToolbarRef,
    createObjectSelectionBounds,
    createObjectSelectedLayer,
    objectDragStore,
    imageDragStore,
    vectorDragStore,
    personalizeMode,
    isSharedLayerPick,
    viewportCursor,
    textEditing,
    meshWarp,
    toolbarRef,
    placeholderToolbarRef,
    dynamicToolbarRef,
    optimisticSelectedLayerId,
    marqueeOverlayRef,
  } = props;

  // Resolve the selected image layer recursively (so a nested image inside
  // an OBJECT group is found) and capture its ancestors in one pass — both
  // the toolbar-visibility check and the world-space anchor need them.
  const selectedImageContext = useMemo(() => {
    if (!activeLayoutId) return null;
    const effectiveLayerId = optimisticSelectedLayerId ?? primarySelectedLayerId;
    if (!effectiveLayerId) return null;
    const layout = safeLayoutItems.find((item) => item.id === activeLayoutId);
    if (!layout?.layers) return null;
    const selectableLayers = layout.layers.filter(isSelectableArtworkLayer);
    return findNodeContext(selectableLayers, effectiveLayerId);
  }, [safeLayoutItems, activeLayoutId, primarySelectedLayerId, optimisticSelectedLayerId]);

  const selectedChromeLayer = selectedImageContext?.layer as
    | (ArtworkImageLayer | ArtworkVectorLayer)
    | undefined;
  const selectedLayer = selectedChromeLayer as ArtworkImageLayer | undefined;
  const selectedLayerAncestors = selectedImageContext?.ancestors ?? [];

  const isPlaceholderLayer = useMemo(() => {
    return (
      selectedChromeLayer?.type === 'IMAGE' && selectedChromeLayer?.config?.placeholder === true
    );
  }, [selectedChromeLayer]);

  const isDynamicLayer = useMemo(() => {
    return selectedChromeLayer?.type === 'IMAGE' && selectedChromeLayer?.config?.dynamic === true;
  }, [selectedChromeLayer]);

  const imageToolbarKind = isPlaceholderLayer ? 'placeholder' : isDynamicLayer ? 'dynamic' : null;

  const isSelectedChromeLayerShared = isSharedLayer(selectedChromeLayer);
  const canShareSelectedChromeLayer =
    selectedChromeLayer !== undefined &&
    selectedLayerAncestors.length === 0 &&
    isShareableArtworkLayer(selectedChromeLayer);
  const shareSelectedChromeLayer = useCallback(() => {
    if (selectedChromeLayer) handleShareLayers([selectedChromeLayer.id]);
  }, [handleShareLayers, selectedChromeLayer]);
  const detachSelectedChromeLayer = useCallback(() => {
    if (selectedChromeLayer) handleDetachLayers([selectedChromeLayer.id]);
  }, [handleDetachLayers, selectedChromeLayer]);

  const vectorToolbarKind = useMemo(() => {
    if (selectedChromeLayer?.type !== 'VECTOR') return null;
    if (selectedChromeLayer?.config?.placeholder === true) return 'placeholder' as const;
    if (selectedChromeLayer?.config?.dynamic === true) return 'dynamic' as const;
    return null;
  }, [selectedChromeLayer]);

  const selectedImageAnchor = useMemo(() => {
    if (!selectedLayer) return null;
    const layout = safeLayoutItems.find((item) => item.id === activeLayoutId);
    if (!layout) return null;
    const layoutOffset = { x: layout.xCoordinate, y: layout.yCoordinate };
    const bounds = computeToolbarLayerBounds(
      artworkTextWarps,
      editorTextMeasurements,
      selectedLayer,
      selectedLayerAncestors,
      layoutOffset,
    );
    return { bounds, rotation: bounds.rotation };
  }, [selectedLayer, selectedLayerAncestors, safeLayoutItems, activeLayoutId]);

  const imageToolbarAnchor = useFloatingToolbarAnchor(
    selectedImageAnchor
      ? {
          x: selectedImageAnchor.bounds.x,
          y: selectedImageAnchor.bounds.y,
          width: selectedImageAnchor.bounds.width,
          height: selectedImageAnchor.bounds.height,
          rotation: selectedImageAnchor.rotation,
        }
      : null,
  );

  const kindToolbarSelectionBounds = useMemo(
    () => (selectedImageAnchor ? computeRotatedAabbRect(selectedImageAnchor.bounds) : null),
    [selectedImageAnchor],
  );

  const objectToolbarRotation = createObjectSelectedLayer?.rotation ?? 0;

  // A kind's own floating toolbar comes from its layer UI (plugin kinds included).
  const KindToolbar = selectedChromeLayer
    ? (layerUIOf(selectedChromeLayer)?.Toolbar as unknown as
        | React.ComponentType<LayerToolbarProps<SelectableArtworkLayer>>
        | undefined)
    : undefined;

  const showObjectToolbar = canGroupSelection || canUngroupSelection || isObjectSelection;
  const isPersonalizeMode = personalizeMode !== null;
  const isSelectOnlyMode = isPersonalizeMode || isSharedLayerPick;
  const personalizeBoard = personalizeMode
    ? (safeLayoutItems.find((item) => item.id === personalizeMode.layoutId) ?? null)
    : null;

  return (
    <div
      className='absolute left-0 top-0 pointer-events-none'
      style={{ zIndex: 1 }}
      {...CANVAS_SURFACE_PROPS}
    >
      <div ref={cameraTransformRef} style={{ transform: cameraTransform, transformOrigin: '0 0' }}>
        <div
          ref={marqueeOverlayRef}
          className='pointer-events-none absolute left-0 top-0'
          style={{ display: 'none' }}
        >
          <div
            className='absolute left-0 top-0 border border-dashed'
            style={{
              ...nonScaleFillStyle(cameraZoom),
              borderColor: SELECTION_OVERLAY_BORDER_COLOR,
              backgroundColor: SELECTION_OVERLAY_FILL_COLOR,
            }}
          />
        </div>

        {getBoardCardLayouts(safeLayoutItems).map((board) => (
          <ArtworkBoardCard
            key={board.id}
            board={board}
            isActive={activeLayoutId === board.id}
            isSelected={isBoardSelectionHighlighted(board.id, selectedLayoutIds, selectedLayerIds)}
            blockedDirections={blockedByBoard.get(board.id) ?? EMPTY_DIRECTION_SET}
            isEditingTitle={editingLayoutId === board.id}
            viewportCursor={viewportCursor}
            selectedLayerIds={selectedLayerIds}
            onStartEditTitle={startEditTitle}
            onRenameTitle={renameTitle}
            onCancelEditTitle={cancelEditTitle}
            onMoveLayout={handleMoveLayout}
            onCreateLayout={handleCreateLayout}
            onPreviewLayout={previewLayout}
            onClearPreviewLayout={clearLayoutPreview}
            onClick={handleBoardClick}
            onSelect={handleBoardSelect}
            isLayerDragging={isLayerDragging}
            textEditing={textEditing}
            meshWarp={meshWarp}
            toolbarRef={toolbarRef}
            isActiveEditingBoard={activeBoardId === board.id}
            hideEdgeControls={isSelectOnlyMode}
          />
        ))}

        <ArtworkCanvasOverlays layoutPreview={layoutPreview} zoom={cameraZoom} />

        <CanvasDropGuideLayer store={objectDragStore} boards={safeLayoutItems} />
        {imageDragStore && (
          <CanvasDropGuideLayer
            store={imageDragStore}
            boards={safeLayoutItems}
            previewSrc={dragItemSrc}
          />
        )}
        {vectorDragStore && (
          <CanvasDropGuideLayer
            store={vectorDragStore}
            boards={safeLayoutItems}
            previewSrc={dragItemSrc}
          />
        )}
      </div>

      {!isPersonalizeMode && (
        <ArtworkSelectionToolbar
          onArrange={handleArrangeLayouts}
          onDelete={handleDeleteSelectedLayouts}
          onDuplicate={handleDuplicateSelectedLayouts}
          onRenameLayout={startEditTitle}
        />
      )}

      {personalizeMode && personalizeBoard && (
        <PersonalizeLayerSwitcher board={personalizeBoard} layerId={personalizeMode.layerId} />
      )}

      {!isSelectOnlyMode &&
        hasLayerSelection &&
        !isLayerDragging &&
        showObjectToolbar &&
        createObjectSelectionBounds &&
        (selectedLayerIds.length > 1 ||
          (!isPlaceholderLayer && !isDynamicLayer && !vectorToolbarKind)) && (
          <ObjectSelectionToolbar
            selectionBounds={createObjectSelectionBounds}
            rotation={objectToolbarRotation}
            isObjectSelection={isObjectSelection}
            canGroupSelection={canGroupSelection}
            canUngroupSelection={canUngroupSelection}
            createFromSelection={createFromSelection}
            groupSelection={groupSelection}
            ungroupSelection={ungroupSelection}
            handleDuplicateSelectedLayer={handleDuplicateSelectedLayer}
            handleCopySelectedLayer={handleCopySelectedLayer}
            handlePasteSelectedLayer={handlePasteSelectedLayer}
            canPasteLayer={canPasteLayer}
            handleDeleteSelectedLayer={handleDeleteSelectedLayer}
            handleShareLayers={handleShareLayers}
            handleDetachLayers={handleDetachLayers}
            reorderLayer={reorderLayer}
            activeLayoutId={activeLayoutId}
            selectedLayerIds={selectedLayerIds}
            primarySelectedLayerId={primarySelectedLayerId}
            toolbarRef={objectToolbarRef}
          />
        )}
      {!isSelectOnlyMode &&
        imageToolbarKind &&
        selectedLayer &&
        imageToolbarAnchor &&
        !isLayerDragging &&
        selectedLayerIds.length <= 1 && (
          <ImageLayerToolbarRenderer
            kind={imageToolbarKind}
            selectedLayer={selectedLayer}
            activeLayoutId={activeLayoutId}
            primarySelectedLayerId={primarySelectedLayerId}
            anchor={imageToolbarAnchor}
            placeholderToolbarRef={placeholderToolbarRef}
            dynamicToolbarRef={dynamicToolbarRef}
            onDelete={handleDeleteSelectedLayer}
            onCopy={handleCopySelectedLayer}
            onPaste={handlePasteSelectedLayer}
            canPaste={canPasteLayer}
            onDuplicate={handleDuplicateSelectedLayer}
            isSharedLayer={isSelectedChromeLayerShared}
            onCreateShareLayer={canShareSelectedChromeLayer ? shareSelectedChromeLayer : undefined}
            onDetachShareLayer={canShareSelectedChromeLayer ? detachSelectedChromeLayer : undefined}
            reorderLayer={reorderLayer}
          />
        )}
      {!isSelectOnlyMode &&
        vectorToolbarKind &&
        selectedLayer &&
        imageToolbarAnchor &&
        !isLayerDragging &&
        selectedLayerIds.length <= 1 && (
          <VectorLayerToolbarRenderer
            kind={vectorToolbarKind}
            selectedLayer={selectedChromeLayer as ArtworkVectorLayer}
            activeLayoutId={activeLayoutId}
            primarySelectedLayerId={primarySelectedLayerId}
            anchor={imageToolbarAnchor}
            placeholderToolbarRef={placeholderToolbarRef}
            dynamicToolbarRef={dynamicToolbarRef}
            onDelete={handleDeleteSelectedLayer}
            onCopy={handleCopySelectedLayer}
            onPaste={handlePasteSelectedLayer}
            canPaste={canPasteLayer}
            onDuplicate={handleDuplicateSelectedLayer}
            isSharedLayer={isSelectedChromeLayerShared}
            onCreateShareLayer={canShareSelectedChromeLayer ? shareSelectedChromeLayer : undefined}
            onDetachShareLayer={canShareSelectedChromeLayer ? detachSelectedChromeLayer : undefined}
            reorderLayer={reorderLayer}
          />
        )}
      {!isSelectOnlyMode &&
        KindToolbar &&
        selectedChromeLayer &&
        imageToolbarAnchor &&
        !isLayerDragging &&
        textEditing.editingTextLayerId !== selectedChromeLayer.id &&
        selectedLayerIds.length <= 1 && (
          <KindToolbar
            layer={selectedChromeLayer}
            activeLayoutId={activeLayoutId}
            primarySelectedLayerId={primarySelectedLayerId}
            anchor={imageToolbarAnchor}
            onDelete={handleDeleteSelectedLayer}
            onCopy={handleCopySelectedLayer}
            onPaste={handlePasteSelectedLayer}
            canPaste={canPasteLayer}
            onDuplicate={handleDuplicateSelectedLayer}
            reorderLayer={reorderLayer}
            isSharedLayer={isSelectedChromeLayerShared}
            onCreateShareLayer={canShareSelectedChromeLayer ? shareSelectedChromeLayer : undefined}
            onDetachShareLayer={canShareSelectedChromeLayer ? detachSelectedChromeLayer : undefined}
            selectionBounds={kindToolbarSelectionBounds}
          />
        )}
    </div>
  );
});
