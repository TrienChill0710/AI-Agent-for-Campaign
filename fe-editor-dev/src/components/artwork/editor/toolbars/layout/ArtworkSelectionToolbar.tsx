'use client';

import React, { memo, useMemo, type ComponentProps } from 'react';
import ArtworkLayoutToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkLayoutToolbar';
import ArtworkMultiLayoutToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkMultiLayoutToolbar';
import { useViewportBounds } from '@/components/artwork/editor/canvas/ViewportBoundsContext';
import { useArtworkBoardDerivations } from '@/hooks/artwork/editor/useArtworkBoardDerivations';
import { useImperativeCameraPosition } from '@/hooks/artwork/editor/useImperativeCameraPosition';
import { layoutBackgroundToColor } from '@/lib/artwork/layoutBackgroundColor';
import { useLayoutBackgroundPanelStore } from '@/stores/artwork/layoutBackgroundPanelStore';
import type { SelectionRect } from '@/utils/artworkEditor.util';
import {
  useArtworkEditorActions,
  useArtworkEditorClipboardState,
  useArtworkEditorLayoutState,
  useArtworkEditorStore,
  useArtworkLayoutItems,
} from '@/stores/artworkEditorStore';

/** True when at least half of the selected layouts satisfy `predicate` (e.g. hidden/locked). */
function isMajoritySelected<T extends { id: string }>(
  items: T[],
  selectedLayoutIds: string[],
  predicate: (item: T) => boolean,
): boolean {
  const matching = items.filter(
    (item) => selectedLayoutIds.includes(item.id) && predicate(item),
  ).length;
  return matching >= selectedLayoutIds.length / 2;
}

type ArtworkSelectionToolbarProps = {
  onArrange: ComponentProps<typeof ArtworkMultiLayoutToolbar>['onArrange'];
  onDelete: (layoutIds: string[]) => void;
  onDuplicate: (layoutIds: string[]) => void;
  onRenameLayout: (layoutId: string) => void;
};

/**
 * Floating toolbar anchored above the active/selected layout(s). All of its data is read
 * straight from the store (selection, layouts, clipboard flags, board derivations); the view
 * only supplies the handlers that depend on its own camera/viewport state — delete, duplicate,
 * arrange (which focus/zoom the canvas) and rename (which drives shared edit state).
 */
const ArtworkSelectionToolbar = memo(function ArtworkSelectionToolbar({
  onArrange,
  onDelete,
  onDuplicate,
  onRenameLayout,
}: ArtworkSelectionToolbarProps): React.ReactElement | null {
  const layoutItems = useArtworkLayoutItems();
  const { activeLayoutId, selectedLayoutIds, primarySelectedLayerId } =
    useArtworkEditorLayoutState();
  const { canPasteLayout, canPasteProperties } = useArtworkEditorClipboardState();
  const {
    copyLayouts,
    pasteLayouts,
    copyLayoutProperties,
    pasteLayoutProperties,
    toggleLayoutsHidden,
    toggleLayoutsLocked,
  } = useArtworkEditorActions();
  const backgroundPanelLayoutId = useLayoutBackgroundPanelStore((s) => s.layoutId);
  const toggleBackgroundPanel = useLayoutBackgroundPanelStore((s) => s.toggle);
  const closeBackgroundPanel = useLayoutBackgroundPanelStore((s) => s.close);
  const sharedLayerPickLayoutId = useArtworkEditorStore((s) => s.sharedLayerPickLayoutId);
  const enterSharedLayerPick = useArtworkEditorStore((s) => s.enterSharedLayerPick);
  const exitSharedLayerPick = useArtworkEditorStore((s) => s.exitSharedLayerPick);
  const hidesForLayerSelection =
    primarySelectedLayerId !== null && sharedLayerPickLayoutId === null;
  // Board name normalization is irrelevant here (derivations use geometry/flags only), so the
  // raw store layouts feed the derivations directly — no need for the view's safe layouts.
  const { activeBoard, hasMultiSelection, selectedBoards, toolbarAnchor } =
    useArtworkBoardDerivations({
      safeLayoutItems: layoutItems,
      activeLayoutId,
      selectedLayoutIds,
    });

  // The selection toolbar is anchored to a board-local point but needs to
  // follow the board during pan. Subscribe to camera imperatively so panning
  // does NOT re-render this toolbar (only updates the DOM `left`/`top`).
  // The anchor is clamped to the visible canvas viewport so the toolbar stays
  // on-screen when the board is panned/zoomed off it.
  const TOOLBAR_GAP = 112;
  const { getViewportRect } = useViewportBounds();

  // Union rect of the selected board(s) so the clamp flips the toolbar below
  // rather than letting a clamped toolbar cover the layout(s) it belongs to.
  const selectionBounds = useMemo<SelectionRect | null>(() => {
    if (hidesForLayerSelection || selectedBoards.length === 0) return null;
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const board of selectedBoards) {
      minX = Math.min(minX, board.xCoordinate);
      minY = Math.min(minY, board.yCoordinate);
      maxX = Math.max(maxX, board.xCoordinate + board.width);
      maxY = Math.max(maxY, board.yCoordinate + board.height);
    }
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }, [selectedBoards, hidesForLayerSelection]);

  const { setPositionEl } = useImperativeCameraPosition(
    toolbarAnchor?.left ?? 0,
    toolbarAnchor?.top ?? 0,
    0,
    -TOOLBAR_GAP,
    { getViewportRect, mode: 'selection', selection: selectionBounds, flipGapScreen: TOOLBAR_GAP },
  );

  if (!activeBoard || !toolbarAnchor || hidesForLayerSelection || selectedBoards.length === 0)
    return null;

  return (
    <div
      ref={setPositionEl}
      className='pointer-events-auto absolute z-10'
      onPointerDown={(event) => event.stopPropagation()}
      style={{
        transform: 'translateX(-50%)',
      }}
    >
      {hasMultiSelection ? (
        <ArtworkMultiLayoutToolbar
          disableDelete={layoutItems.filter((l) => !l.isCanvas).length <= 1}
          onArrange={onArrange}
          onDelete={() => onDelete(selectedLayoutIds)}
          onDuplicate={() => onDuplicate(selectedLayoutIds)}
          onCopy={() => copyLayouts(selectedLayoutIds)}
          onPaste={pasteLayouts}
          canPaste={canPasteLayout}
          onToggleHidden={() => toggleLayoutsHidden(selectedLayoutIds)}
          onToggleLocked={() => toggleLayoutsLocked(selectedLayoutIds)}
          isHidden={isMajoritySelected(layoutItems, selectedLayoutIds, (item) => item.hidden)}
          isLocked={isMajoritySelected(layoutItems, selectedLayoutIds, (item) => item.locked)}
        />
      ) : (
        <ArtworkLayoutToolbar
          disableDelete={layoutItems.filter((l) => !l.isCanvas).length <= 1}
          isCreateSharedLayerActive={sharedLayerPickLayoutId === activeBoard.id}
          onCreateSharedLayer={() => {
            if (sharedLayerPickLayoutId === activeBoard.id) {
              exitSharedLayerPick();
              return;
            }
            closeBackgroundPanel();
            enterSharedLayerPick(activeBoard.id);
          }}
          onDelete={() => onDelete([activeBoard.id])}
          onDuplicate={() => onDuplicate([activeBoard.id])}
          onRenameLayout={() => onRenameLayout(activeBoard.id)}
          backgroundColor={layoutBackgroundToColor(activeBoard.background)}
          isBackgroundPanelOpen={backgroundPanelLayoutId === activeBoard.id}
          onBackground={() => {
            if (sharedLayerPickLayoutId !== null) exitSharedLayerPick();
            toggleBackgroundPanel(activeBoard.id);
          }}
          onCopy={() => copyLayouts([activeBoard.id])}
          onPaste={pasteLayouts}
          canPaste={canPasteLayout}
          onCopyProperties={() => copyLayoutProperties(activeBoard.id)}
          onPasteProperties={() => pasteLayoutProperties([activeBoard.id])}
          canPasteProperties={canPasteProperties}
          onToggleHidden={() => toggleLayoutsHidden([activeBoard.id])}
          onToggleLocked={() => toggleLayoutsLocked([activeBoard.id])}
          isHidden={activeBoard.hidden}
          isLocked={activeBoard.locked}
        />
      )}
    </div>
  );
});

ArtworkSelectionToolbar.displayName = 'ArtworkSelectionToolbar';

export default ArtworkSelectionToolbar;
