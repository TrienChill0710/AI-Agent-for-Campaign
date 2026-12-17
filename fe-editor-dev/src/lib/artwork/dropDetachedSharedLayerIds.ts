interface LayoutLike {
  id: string | number;
  layers?: unknown[];
}

type SharedFields = { id?: unknown; isSharedLayer?: boolean; sharedLayerId?: string };

export function dropDetachedSharedLayerIds<T extends LayoutLike>(
  layoutItems: T[],
  layoutId: string,
  layerIds: readonly string[],
): T[] {
  const target = layoutItems.find((item) => item.id === layoutId);
  if (!target?.layers) return layoutItems;
  const wanted = new Set(layerIds);
  let changed = false;
  const layers = target.layers.map((layer) => {
    const record = layer as SharedFields | null;
    if (!record || !wanted.has(String(record.id))) return layer;
    if (record.isSharedLayer === true || record.sharedLayerId === undefined) return layer;
    changed = true;
    const { sharedLayerId: _, ...rest } = record;
    return rest;
  });
  return changed
    ? layoutItems.map((item) => (item === target ? { ...item, layers } : item))
    : layoutItems;
}
