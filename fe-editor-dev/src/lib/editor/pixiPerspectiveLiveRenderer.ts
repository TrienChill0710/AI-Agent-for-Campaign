import {
  boxQuad,
  homographyFromQuads,
  type Quad,
} from '@makeit-pod/core/shared/geometry/homography';
import type { Pt2D } from '@makeit-pod/core/shared/geometry/perspectiveProjection';
import { paintSlot } from '@/lib/mockup/sharedMockupPainter';

type QuadCorners = [Pt2D, Pt2D, Pt2D, Pt2D];

export type PixiPerspectiveRenderResult = {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
};

export interface PixiPerspectiveRenderOptions {
  /** Kept for callers; every render is the exact projective map now. */
  mode?: 'bilinear' | 'homography';
  sourceWidth?: number;
  sourceHeight?: number;
  pixelRatio?: number;
}

/**
 * Draws a source onto a perspective quad (top-left, top-right, bottom-right, bottom-left) with
 * the mockup painter: the exact projective map, per pixel, as the storefront and the server
 * draw it. The result is placed at the quad's bounds (logical units), its backing store at
 * `pixelRatio`. Kept under its old name for the nodes, overlay and campaign that use it.
 */
export class PixiPerspectiveLiveRenderer {
  private canvas: HTMLCanvasElement;
  private source: HTMLCanvasElement | null = null;
  private destroyed = false;

  private constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  static create() {
    return Promise.resolve(new PixiPerspectiveLiveRenderer(document.createElement('canvas')));
  }

  setSource(source: HTMLCanvasElement) {
    if (this.destroyed) return;
    this.source = source;
  }

  /** The source is read on every render; nothing to refresh. */
  updateSource() {}

  render(
    corners: QuadCorners,
    options?: PixiPerspectiveRenderOptions,
  ): PixiPerspectiveRenderResult | null {
    if (this.destroyed || !this.source) return null;

    const xs = corners.map((p) => p.x);
    const ys = corners.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const logicalW = Math.max(1e-6, Math.max(...xs) - minX);
    const logicalH = Math.max(1e-6, Math.max(...ys) - minY);
    if (![minX, minY, logicalW, logicalH].every(Number.isFinite)) return null;

    const pixelRatio = Math.max(1, options?.pixelRatio ?? 1);
    const rasterW = Math.max(1, Math.ceil(logicalW * pixelRatio));
    const rasterH = Math.max(1, Math.ceil(logicalH * pixelRatio));
    const sourceWidth = Math.max(1, options?.sourceWidth ?? this.source.width);
    const sourceHeight = Math.max(1, options?.sourceHeight ?? this.source.height);
    const target = corners.map((corner) => ({
      x: (corner.x - minX) * pixelRatio,
      y: (corner.y - minY) * pixelRatio,
    })) as Quad;
    const transform = homographyFromQuads(boxQuad(sourceWidth, sourceHeight), target);
    if (!transform) return null;

    paintSlot({
      source: this.source,
      box: { width: sourceWidth, height: sourceHeight },
      transform,
      target: this.canvas,
      width: rasterW,
      height: rasterH,
    });
    return { canvas: this.canvas, x: minX, y: minY, width: logicalW, height: logicalH };
  }

  getCanvas() {
    return this.canvas;
  }

  destroy() {
    this.destroyed = true;
    this.source = null;
  }
}
