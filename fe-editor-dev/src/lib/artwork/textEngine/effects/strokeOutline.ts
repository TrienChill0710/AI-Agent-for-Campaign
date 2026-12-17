import type { TextMask } from '@makeit-pod/core/artwork/engines/text/types';
import { createCanvas, getCanvasContext } from '@/lib/artwork/textEngine/utils/canvas';
import { drawPathCommands } from '@/lib/artwork/textEngine/render/pathCanvasRenderer';
import {
  extractOutlineCommands,
  type InsidePointTester,
} from '@makeit-pod/core/artwork/engines/text/outline';
import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';

const SAMPLE_STEP_PX = 2;
const PROBE_OFFSET_PX = 1;
const RASTER_MARGIN_PX = 2;
const ID_SPACING = 16;
const ID_TOLERANCE = 3;
const MIN_INSIDE_ALPHA = 128;

type OutlineCacheEntry = {
  scale: number;
  stroke?: PathCommand[][];
  union?: PathCommand[][];
};

const outlineCache = new WeakMap<PathCommand[][], OutlineCacheEntry>();

function pathId(pathIndex: number): number {
  return (pathIndex + 1) * ID_SPACING;
}

function idColor(pathIndex: number): string {
  const id = pathId(pathIndex);
  return `rgb(${id & 255},${(id >> 8) & 255},${(id >> 16) & 255})`;
}

function matchesId(data: Uint8ClampedArray, offset: number, pathIndex: number): boolean {
  if (data[offset + 3] < MIN_INSIDE_ALPHA) return false;
  const id = pathId(pathIndex);
  return (
    Math.abs(data[offset] - (id & 255)) <= ID_TOLERANCE &&
    Math.abs(data[offset + 1] - ((id >> 8) & 255)) <= ID_TOLERANCE &&
    Math.abs(data[offset + 2] - ((id >> 16) & 255)) <= ID_TOLERANCE
  );
}

function paintIds(ctx: CanvasRenderingContext2D, paths: PathCommand[][]) {
  paths.forEach((commands, pathIndex) => {
    if (commands.length === 0) return;
    ctx.fillStyle = idColor(pathIndex);
    drawPathCommands(ctx, [commands]);
    ctx.fill('nonzero');
  });
}

type IdRaster = {
  ctx: CanvasRenderingContext2D;
  ids: Uint8ClampedArray;
  width: number;
  height: number;
  originX: number;
  originY: number;
  scale: number;
};

function createIdRaster(mask: TextMask, scale: number): IdRaster {
  const { paths, bounds } = mask;
  const width = Math.ceil(bounds.width * scale) + RASTER_MARGIN_PX * 2;
  const height = Math.ceil(bounds.height * scale) + RASTER_MARGIN_PX * 2;
  const originX = RASTER_MARGIN_PX - bounds.x * scale;
  const originY = RASTER_MARGIN_PX - bounds.y * scale;
  const canvas = createCanvas(width, height);
  const ctx = getCanvasContext(canvas);

  ctx.setTransform(scale, 0, 0, scale, originX, originY);
  paintIds(ctx, paths);
  const ids = ctx.getImageData(0, 0, width, height).data;

  return { ctx, ids, width, height, originX, originY, scale };
}

function pixelOffset(raster: IdRaster, deviceX: number, deviceY: number): number {
  const px = Math.floor(deviceX);
  const py = Math.floor(deviceY);
  if (px < 0 || py < 0 || px >= raster.width || py >= raster.height) return -1;
  return (py * raster.width + px) * 4;
}

function createInsidePointTester(mask: TextMask, raster: IdRaster): InsidePointTester {
  const { paths } = mask;
  const { ctx, ids, originX, originY, scale } = raster;
  const glyphPaths: (Path2D | null)[] = paths.map(() => null);

  return (pathIndex, x, y) => {
    const deviceX = x * scale + originX;
    const deviceY = y * scale + originY;
    const offset = pixelOffset(raster, deviceX, deviceY);
    if (offset < 0) return false;
    if (ids[offset + 3] < MIN_INSIDE_ALPHA) return false;
    if (matchesId(ids, offset, pathIndex)) return true;
    let glyphPath = glyphPaths[pathIndex];
    if (!glyphPath) {
      glyphPath = new Path2D();
      drawPathCommands(glyphPath, [paths[pathIndex]]);
      glyphPaths[pathIndex] = glyphPath;
    }
    return ctx.isPointInPath(glyphPath, deviceX, deviceY, 'nonzero');
  };
}

function createUnionPointTester(raster: IdRaster): InsidePointTester {
  const { ids, originX, originY, scale } = raster;

  return (_pathIndex, x, y) => {
    const offset = pixelOffset(raster, x * scale + originX, y * scale + originY);
    return offset >= 0 && ids[offset + 3] >= MIN_INSIDE_ALPHA;
  };
}

function getCacheEntry(mask: TextMask, scale: number): OutlineCacheEntry {
  const cached = outlineCache.get(mask.paths);
  if (cached && cached.scale === scale) return cached;
  const entry: OutlineCacheEntry = { scale };
  outlineCache.set(mask.paths, entry);
  return entry;
}

function extractOutline(mask: TextMask, scale: number, isInside: InsidePointTester) {
  return extractOutlineCommands(
    mask.paths,
    isInside,
    SAMPLE_STEP_PX / scale,
    PROBE_OFFSET_PX / scale,
  );
}

export function getStrokeOutlinePaths(mask: TextMask, scale: number): PathCommand[][] {
  const entry = getCacheEntry(mask, scale);
  if (!entry.stroke) {
    const raster = createIdRaster(mask, scale);
    entry.stroke = extractOutline(mask, scale, createInsidePointTester(mask, raster));
  }
  return entry.stroke;
}

export function getUnionOutlinePaths(mask: TextMask, scale: number): PathCommand[][] {
  const entry = getCacheEntry(mask, scale);
  if (!entry.union) {
    const raster = createIdRaster(mask, scale);
    entry.union = extractOutline(mask, scale, createUnionPointTester(raster));
  }
  return entry.union;
}
