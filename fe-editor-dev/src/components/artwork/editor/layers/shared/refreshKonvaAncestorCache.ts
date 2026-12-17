import type Konva from 'konva';

export function refreshKonvaAncestorCache(node: Konva.Node | null): void {
  let ancestor: Konva.Node | null = node;
  while (ancestor && !ancestor.isCached()) ancestor = ancestor.getParent();
  if (!ancestor) return;
  try {
    const pixelRatio: number | undefined = ancestor._getCanvasCache()?.scene?.getPixelRatio();
    ancestor.cache(pixelRatio ? { pixelRatio } : undefined);
    ancestor.getLayer()?.batchDraw();
  } catch {
    // zero-size node — skip
  }
}
