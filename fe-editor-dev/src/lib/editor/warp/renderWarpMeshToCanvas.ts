import type { WarpPoint, WarpTriangle } from '@makeit-pod/core/mockup/model/mockup';
import { paintSlot } from '@/lib/mockup/sharedMockupPainter';

export interface RenderedWarpBitmap {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The source bent along the warp mesh, drawn by the mockup painter (the storefront and the
 * server draw the same, and the GPU leaves no seams between triangles). `x/y/width/height` are
 * the mesh bounds in logical units for the Konva image; the backing store is at `pixelRatio`.
 * `width × height` is the source's logical size (its backing store may be at a pixel ratio).
 */
export function renderWarpMeshToCanvas(
  source: HTMLCanvasElement,
  sourceMesh: WarpPoint[],
  mesh: WarpPoint[],
  triangles: WarpTriangle[],
  width: number,
  height: number,
  targetCanvas?: HTMLCanvasElement | null,
  pixelRatio = 1,
): RenderedWarpBitmap {
  const canvas = targetCanvas ?? document.createElement('canvas');
  const xs = mesh.map((point) => point.x);
  const ys = mesh.map((point) => point.y);
  const minX = Math.floor(xs.length > 0 ? Math.min(...xs) : 0);
  const minY = Math.floor(ys.length > 0 ? Math.min(...ys) : 0);
  const maxX = Math.ceil(xs.length > 0 ? Math.max(...xs) : width);
  const maxY = Math.ceil(ys.length > 0 ? Math.max(...ys) : height);
  const normalizedWidth = Math.max(1, maxX - minX);
  const normalizedHeight = Math.max(1, maxY - minY);
  const result = { canvas, x: minX, y: minY, width: normalizedWidth, height: normalizedHeight };

  const pr = Math.max(1, pixelRatio);
  const rasterWidth = Math.max(1, Math.round(normalizedWidth * pr));
  const rasterHeight = Math.max(1, Math.round(normalizedHeight * pr));
  if (mesh.length === 0 || mesh.length !== sourceMesh.length || triangles.length === 0) {
    canvas.width = rasterWidth;
    canvas.height = rasterHeight;
    return result;
  }

  paintSlot({
    source,
    box: { width, height },
    // Mesh points are in the print area's frame; the bitmap starts at the mesh bounds.
    transform: [pr, 0, -minX * pr, 0, pr, -minY * pr, 0, 0, 1],
    mesh: {
      vertices: mesh.map((point) => [point.x, point.y]),
      uvs: sourceMesh.map((point) => [point.x, point.y]),
      triangles: triangles.map((triangle) => [...triangle]),
    },
    target: canvas,
    width: rasterWidth,
    height: rasterHeight,
  });
  return result;
}
