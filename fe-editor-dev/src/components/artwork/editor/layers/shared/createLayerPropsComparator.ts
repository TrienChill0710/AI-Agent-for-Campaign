type LayerProps = {
  isSelected?: unknown;
  isMultiSelected?: unknown;
  layoutId?: unknown;
  ancestorRotation?: unknown;
  onSelect?: unknown;
  onDragStart?: unknown;
  onDragStateChange?: unknown;
  onLayerDragMove?: unknown;
  onSnapDragMove?: unknown;
  zoom?: unknown;
  layer?: unknown;
};

function getByPath(obj: Record<string, unknown> | null, path: string): unknown {
  let cur: unknown = obj;
  for (const key of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/**
 * Factory for the memo comparator of simple layer canvas items (image/vector —
 * the generic registry kinds). Compares selection flags, the layout/anchor
 * props and the layer's DISPLAY fields by path, so an item re-renders only
 * when its own visible content changed — NOT when a sibling layer in the same
 * board changed (a warp knot drag-end, a move, a payload edit re-renders the
 * whole board renderer).
 *
 * Callback props (onSelect/onDragStart/...) are intentionally EXCLUDED: the
 * board renderers rebuild them as fresh closures every render, so comparing
 * them would defeat the memo entirely. Ignoring them is safe because every
 * callback either reads the store lazily at call time, closes over `layer`
 * (whose DISPLAY fields are compared — a real change re-renders the item and
 * refreshes the handlers), or fires only after a selection interaction that
 * flipped `isSelected` (which re-renders the item first). Dragging is
 * imperative (no per-move re-render), so no new staleness window appears.
 */
export function createLayerPropsComparator(
  extraLayerFields: string[] = [],
): (prev: LayerProps, next: LayerProps) => boolean {
  const basePropFields = [
    'isSelected',
    'isMultiSelected',
    'layoutId',
    'ancestorRotation',
    'zoom',
  ] as const;

  const baseLayerFields = [
    'id',
    'src',
    'xCoordinate',
    'yCoordinate',
    'width',
    'height',
    'rotation',
    'opacity',
    'blendingMode',
    'locked',
    'isSharedLayer',
  ];

  const allLayerFields = [...baseLayerFields, ...extraLayerFields];

  return (prev, next) => {
    for (const field of basePropFields) {
      if (prev[field] !== next[field]) return false;
    }
    const a = (prev.layer ?? {}) as Record<string, unknown>;
    const b = (next.layer ?? {}) as Record<string, unknown>;
    for (const field of allLayerFields) {
      if (getByPath(a, field) !== getByPath(b, field)) return false;
    }
    return true;
  };
}
