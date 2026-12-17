import type Konva from 'konva';
import type { ObjectSelectionBounds } from '@makeit-pod/core/artwork/commands/artworkObjectSource';

export const ARTWORK_CHROME_NODE_NAME = 'artwork-chrome';

/** The board background rect — must never be statically cached (zoom-dependent fill). */
export const ARTWORK_BOARD_BACKGROUND_NODE_NAME = '__board_background__';

const boardStages = new Map<string, Konva.Stage>();

export function registerBoardStage(boardId: string, stage: Konva.Stage): void {
  boardStages.set(boardId, stage);
}

export function unregisterBoardStage(boardId: string): void {
  boardStages.delete(boardId);
}

const THUMBNAIL_TARGET_PX = 512;

type CaptureRect = { x: number; y: number; width: number; height: number };

/**
 * Union of the selected nodes' rendered rects (stage-container px). Unlike the
 * layers' stored frame bounds it covers everything actually drawn — strokes,
 * shadows, glyphs past the text frame, warped text — so nothing gets cropped.
 */
function getRenderedRect(nodes: readonly Konva.Node[]): CaptureRect | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    const rect = node.getClientRect();
    if (!(rect.width > 0 && rect.height > 0)) continue;
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function captureLayersThumbnail(
  boardId: string,
  bounds: ObjectSelectionBounds,
  selectedIds: string[],
): string | null {
  const stage = boardStages.get(boardId);
  if (!stage) return null;

  const group = stage.findOne<Konva.Group>(`#layout-${boardId}`);
  if (!group) return null;

  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  if (width <= 0 || height <= 0) return null;

  const zoom = stage.scaleX() || 1;
  const selected = new Set(selectedIds);
  const hidden: Konva.Node[] = [];
  const hide = (node: Konva.Node) => {
    if (node.visible()) {
      node.visible(false);
      hidden.push(node);
    }
  };

  for (const node of Array.from(stage.find(`.${ARTWORK_CHROME_NODE_NAME}`))) hide(node);
  for (const child of Array.from(group.getChildren())) {
    const id = child.id();
    if (!id || !selected.has(id)) hide(child);
  }

  let dataUrl: string | null = null;
  try {
    // Measured after chrome is hidden so selection outlines don't widen it.
    const selectedNodes = Array.from(group.getChildren()).filter((child) =>
      selected.has(child.id()),
    );
    const origin = group.getAbsolutePosition();
    // Fall back to the layers' frame bounds when no node could be measured.
    const rect = getRenderedRect(selectedNodes) ?? {
      x: origin.x + bounds.minX * zoom,
      y: origin.y + bounds.minY * zoom,
      width: width * zoom,
      height: height * zoom,
    };
    // Cap the longest side at THUMBNAIL_TARGET_PX so the uploaded thumbnail
    // stays small.
    const pixelRatio = THUMBNAIL_TARGET_PX / Math.max(rect.width, rect.height);
    dataUrl = stage.toDataURL({
      ...rect,
      pixelRatio,
      mimeType: 'image/webp',
      quality: 0.8,
    });
  } catch (error) {
    console.error('Failed to capture object thumbnail:', error);
  } finally {
    for (const node of hidden) node.visible(true);
    stage.batchDraw();
  }

  return dataUrl;
}

const LAYOUT_SNAPSHOT_MAX_PX = 1024;

export type LayoutSnapshot = {
  background: HTMLCanvasElement | null;
  layers: HTMLCanvasElement;
};

let cachedLayoutSnapshot: { board: object; zoom: number; snapshot: LayoutSnapshot } | null = null;

export function getCachedLayoutSnapshot(board: object, zoom: number): LayoutSnapshot | null {
  const cached = cachedLayoutSnapshot;
  return cached && cached.board === board && cached.zoom === zoom ? cached.snapshot : null;
}

export function captureLayoutSnapshot(
  boardId: string,
  board: { width: number; height: number },
): LayoutSnapshot | null {
  const stage = boardStages.get(boardId);
  const group = stage?.findOne<Konva.Group>(`#layout-${boardId}`);
  if (!stage || !group || board.width <= 0 || board.height <= 0) return null;

  const zoom = stage.scaleX() || 1;
  const chrome = Array.from(group.find(`.${ARTWORK_CHROME_NODE_NAME}`)).filter((node) =>
    node.visible(),
  );
  const background = group.findOne<Konva.Shape>(`.${ARTWORK_BOARD_BACKGROUND_NODE_NAME}`);
  const hadStroke = background?.strokeEnabled() ?? false;
  const backgroundVisible = background?.visible() ?? false;
  const backgroundOpacity = background?.opacity() ?? 1;

  const origin = group.getAbsolutePosition();
  const width = board.width * zoom;
  const height = board.height * zoom;
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const config = {
    x: origin.x,
    y: origin.y,
    width,
    height,
    pixelRatio: Math.min(devicePixelRatio, LAYOUT_SNAPSHOT_MAX_PX / Math.max(width, height)),
  };

  try {
    for (const node of chrome) node.visible(false);
    background?.strokeEnabled(false);
    background?.opacity(1);
    const backgroundCanvas = background && backgroundVisible ? background.toCanvas(config) : null;
    background?.visible(false);
    const snapshot = { background: backgroundCanvas, layers: group.toCanvas(config) };
    cachedLayoutSnapshot = { board, zoom, snapshot };
    return snapshot;
  } catch (error) {
    console.error('Failed to capture layout snapshot:', error);
    return null;
  } finally {
    for (const node of chrome) node.visible(true);
    background?.visible(backgroundVisible);
    background?.opacity(backgroundOpacity);
    background?.strokeEnabled(hadStroke);
  }
}
