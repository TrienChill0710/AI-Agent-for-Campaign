import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

/**
 * Custom React.memo comparator for the text canvas item. The text item is NOT
 * covered by `createLayerPropsComparator`: it compares the layer by REFERENCE
 * so ANY payload/field change (incl. the warp payload, which the path-based
 * comparator does not know about) re-renders the item — the text render
 * pipeline depends on the latest layer object.
 *
 * Like the simple-items comparator, callback props are intentionally excluded:
 * the board renderer rebuilds them as fresh closures on every render, so
 * comparing them would re-render every sibling text layer whenever ONE layer in
 * the board changed (warp knot drag-end, move, payload edit). Ignoring them is
 * safe for the same reasons — the skipped callbacks close over `layer` (which
 * IS compared by reference, so any real change refreshes them), read the store
 * lazily at call time, or fire only after a selection interaction that flipped
 * `isSelected`.
 */
type TextCanvasItemRealProps = {
  layoutId: string;
  layer: ArtworkTextLayer;
  isSelected: boolean;
  isMultiSelected?: boolean;
  isEditing: boolean;
  caretIndex?: number | null;
  selectionEnd?: number | null;
  zoom?: number;
  ancestorRotation?: number;
  distortEditSize?: { width: number; height: number } | null;
};

export function areTextCanvasItemPropsEqual(
  prev: TextCanvasItemRealProps,
  next: TextCanvasItemRealProps,
): boolean {
  return (
    prev.layoutId === next.layoutId &&
    prev.layer === next.layer &&
    prev.isSelected === next.isSelected &&
    prev.isMultiSelected === next.isMultiSelected &&
    prev.isEditing === next.isEditing &&
    prev.caretIndex === next.caretIndex &&
    prev.selectionEnd === next.selectionEnd &&
    prev.zoom === next.zoom &&
    prev.ancestorRotation === next.ancestorRotation &&
    prev.distortEditSize === next.distortEditSize
  );
}

type ObjectCanvasItemRealProps = {
  layoutId: string;
  layer: ArtworkObjectLayer;
  isSelected: boolean;
  isMultiSelected?: boolean;
  rotateIcon: HTMLImageElement | null;
  hideChildren?: boolean;
  onSnapDragMove?: unknown;
  onEnterChild?: unknown;
  onContextMenu?: unknown;
};

/**
 * Memo comparator for the object (group) canvas item — same contract as the
 * text comparator: the layer is compared by REFERENCE (any child edit produces
 * a new object layer) and fresh-closure callbacks are ignored. Only callback
 * PRESENCE is compared, since it toggles behaviour (snap on/off, drill-down,
 * context menu). Without this, adding one object re-rendered — and re-baked —
 * every object already on the board.
 */
export function areObjectCanvasItemPropsEqual(
  prev: ObjectCanvasItemRealProps,
  next: ObjectCanvasItemRealProps,
): boolean {
  return (
    prev.layoutId === next.layoutId &&
    prev.layer === next.layer &&
    prev.isSelected === next.isSelected &&
    prev.isMultiSelected === next.isMultiSelected &&
    prev.rotateIcon === next.rotateIcon &&
    prev.hideChildren === next.hideChildren &&
    !prev.onSnapDragMove === !next.onSnapDragMove &&
    !prev.onEnterChild === !next.onEnterChild &&
    !prev.onContextMenu === !next.onContextMenu
  );
}
