import Konva from 'konva';
import type {
  PrintAreaData,
  WarpAnchor,
  WarpData,
  WarpPoint,
} from '@makeit-pod/core/mockup/model/mockup';
import { buildFinalWarpMesh } from '@makeit-pod/core/mockup/warp/buildFinalWarpMesh';
import type { WarpSurface } from '@makeit-pod/core/mockup/warp/warpSurface';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import {
  getPrintAreaFrameSize,
  getSkewFactorsFromPrintArea,
  type SkewFactors,
} from '@makeit-pod/core/mockup/transform/skewFrame';
import { scaleWarpDataToSize } from '@makeit-pod/core/mockup/warp/scaleWarpDataToSize';

export interface WarpBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LinearAttrs {
  rotation: number;
  skewX: number;
  skewY: number;
  scaleX: number;
  scaleY: number;
}

export function applyLinear(attrs: LinearAttrs, point: { x: number; y: number }) {
  const transform = new Konva.Transform();
  transform.rotate(Konva.Util.degToRad(attrs.rotation));
  transform.skew(attrs.skewX, attrs.skewY);
  transform.scale(attrs.scaleX, attrs.scaleY);
  return transform.point(point);
}

export const printAreaLinearAttrs = (pa: PrintAreaData): LinearAttrs => ({
  rotation: pa.rotation,
  skewX: skewDegToKonva(pa.skewX),
  skewY: skewDegToKonva(pa.skewY),
  scaleX: pa.scaleX,
  scaleY: pa.scaleY,
});

export function getWarpSurfaceBounds(surface: WarpSurface | null): WarpBounds | null {
  if (!surface || surface.vertices.length === 0) return null;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const vertex of surface.vertices) {
    minX = Math.min(minX, vertex.x);
    minY = Math.min(minY, vertex.y);
    maxX = Math.max(maxX, vertex.x);
    maxY = Math.max(maxY, vertex.y);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

const storedBoundsCache = new WeakMap<
  WarpData,
  { width: number; height: number; bounds: WarpBounds | null }
>();

export function getStoredWarpBounds(pa: PrintAreaData): WarpBounds | null {
  if (!pa.warp) return null;
  const cached = storedBoundsCache.get(pa.warp);
  if (cached && cached.width === pa.width && cached.height === pa.height) return cached.bounds;

  const bounds = getWarpSurfaceBounds(buildFinalWarpMesh(pa.width, pa.height, pa.warp).surface);
  storedBoundsCache.set(pa.warp, { width: pa.width, height: pa.height, bounds });
  return bounds;
}

export function getPrintAreaPanelFrameSize(pa: PrintAreaData) {
  const bounds = getStoredWarpBounds(pa);
  if (!bounds) return getPrintAreaFrameSize(pa);
  return {
    width: bounds.width * Math.abs(pa.scaleX),
    height: bounds.height * Math.abs(pa.scaleY),
  };
}

export function getStoredWarpLayerBox(pa: PrintAreaData): WarpBounds | null {
  const bounds = getStoredWarpBounds(pa);
  if (!bounds) return null;
  const attrs = printAreaLinearAttrs(pa);
  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ].map((corner) => applyLinear(attrs, corner));
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: pa.left + minX,
    y: pa.top + minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };
}

export function shiftWarpGeometry<T extends Pick<WarpData, 'meshHandles' | 'anchors'>>(
  warp: T,
  delta: WarpPoint,
): T {
  const shift = (point: WarpPoint) => ({ x: point.x + delta.x, y: point.y + delta.y });
  return {
    ...warp,
    meshHandles: warp.meshHandles.map(shift),
    anchors: warp.anchors.map((anchor) => ({
      ...anchor,
      ...shift(anchor),
      handles: anchor.handles.map(shift) as WarpAnchor['handles'],
    })),
  };
}

/** Where a print area turns and flips around, from its origin, before rotation. */
export function getPrintAreaPivotOffset(
  pa: PrintAreaData,
  factors: SkewFactors = getSkewFactorsFromPrintArea(pa),
  width = pa.width,
  height = pa.height,
) {
  const bounds = getStoredWarpBounds(pa);
  const ratioX = width / Math.max(1e-6, pa.width);
  const ratioY = height / Math.max(1e-6, pa.height);
  const centerX = bounds ? (bounds.x + bounds.width / 2) * ratioX : width / 2;
  const centerY = bounds ? (bounds.y + bounds.height / 2) * ratioY : height / 2;
  const u = factors.scaleX * centerX;
  const v = factors.scaleY * centerY;
  return { x: u + factors.skewX * v, y: factors.skewY * u + v };
}

/** The frame size that makes the panel (bbox) size `panelWidth × panelHeight`. */
export function getFrameSizeForPanelSize(
  pa: PrintAreaData,
  panelWidth: number,
  panelHeight: number,
  minSize: number,
) {
  const panel = getPrintAreaPanelFrameSize(pa);
  const scale = (frame: number, target: number, current: number) =>
    target === current ? frame : (frame * Math.max(minSize, target)) / Math.max(1e-6, current);
  return {
    width: scale(pa.width, panelWidth, panel.width),
    height: scale(pa.height, panelHeight, panel.height),
  };
}

export function resizeWarpedPrintArea(pa: PrintAreaData, width: number, height: number) {
  if (!pa.warp || (width === pa.width && height === pa.height)) return { ...pa, width, height };
  return {
    ...pa,
    width,
    height,
    warp: scaleWarpDataToSize(pa.warp, width, height, pa.width, pa.height),
  };
}
