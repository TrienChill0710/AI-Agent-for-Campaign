import type { LayoutSnapshot } from '@/lib/artwork/objectThumbnail';
import type { ArtworkLayoutPoint } from '@/hooks/artwork/editor/useArtworkLayout';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

export type SelectionRect = { x: number; y: number; width: number; height: number };

export type LayoutPreview = {
  direction: ArtworkLayoutDirection;
  rect: Pick<ArtworkLayoutItem, 'xCoordinate' | 'yCoordinate' | 'width' | 'height'>;
  title: string;
  snapshot: LayoutSnapshot | null;
};

export type ToolbarAnchor = {
  left: number;
  top: number;
};

export function sanitizeLayoutTitle(value: string): string {
  return value.replace(/[<>]/g, '');
}

/**
 * Whether a layout's border shows the blue selection highlight. Selecting a layer also puts its
 * layout in `selectedLayoutIds` (for arrange/multi-layout logic), so the border only highlights
 * when the layout itself is the selection — not while one of its layers is selected.
 */
export function isBoardSelectionHighlighted(
  layoutId: string,
  selectedLayoutIds: readonly string[],
  selectedLayerIds: readonly string[],
): boolean {
  return selectedLayerIds.length === 0 && selectedLayoutIds.includes(layoutId);
}

/** Cursor for the canvas viewport, resolved from the active tool / interaction state. */
export function resolveViewportCursor(
  isPlacingText: boolean,
  isHandToolActive: boolean,
  isPanning: boolean,
): string {
  if (isPlacingText) return 'crosshair';
  if (!isHandToolActive) return 'default';
  return isPanning ? 'grabbing' : 'grab';
}

export function createSelectionRect(
  start: ArtworkLayoutPoint,
  end: ArtworkLayoutPoint,
): SelectionRect {
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const right = Math.max(start.x, end.x);
  const bottom = Math.max(start.y, end.y);

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

export function doesRectIntersectLayout(rect: SelectionRect, layout: ArtworkLayoutItem): boolean {
  return !(
    rect.x + rect.width < layout.xCoordinate ||
    layout.xCoordinate + layout.width < rect.x ||
    rect.y + rect.height < layout.yCoordinate ||
    layout.yCoordinate + layout.height < rect.y
  );
}

export function getToolbarAnchor(
  selectedBoards: ArtworkLayoutItem[],
  activeBoard: ArtworkLayoutItem | null,
  hasMultiSelection: boolean,
): ToolbarAnchor | null {
  if (hasMultiSelection) {
    const minX = Math.min(...selectedBoards.map((board) => board.xCoordinate));
    const maxX = Math.max(...selectedBoards.map((board) => board.xCoordinate + board.width));
    const minY = Math.min(...selectedBoards.map((board) => board.yCoordinate));

    return {
      left: minX + (maxX - minX) / 2,
      top: minY,
    };
  }

  if (!activeBoard) return null;

  return {
    left: activeBoard.xCoordinate + activeBoard.width / 2,
    top: activeBoard.yCoordinate,
  };
}

export function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  const tag = element?.tagName;

  return Boolean(
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element?.isContentEditable,
  );
}

export function isRangeInputTarget(target: EventTarget | null): boolean {
  const element = target as HTMLInputElement | null;
  return element?.tagName === 'INPUT' && element.type === 'range';
}

export function clearSystemClipboard(): void {
  if (typeof navigator === 'undefined') return;
  navigator.clipboard?.writeText('').catch(() => undefined);
}
