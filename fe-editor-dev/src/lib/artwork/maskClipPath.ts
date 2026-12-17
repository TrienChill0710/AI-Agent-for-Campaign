/**
 * Konva clipFunc cho mask group — path được TRACE từ chính alpha raster của
 * mask base (khớp 100% hình đang hiển thị, khác clipFunc cũ parse lại SVG
 * text). Children render LIVE trong group + `clipFunc` → vừa cô lập (Konva
 * save/restore quanh children), vừa không có độ trễ bake, vừa hoạt động cả ở
 * entered-overlay khi đang edit child.
 */

import { toAlphaMask } from '@/lib/editor/alphaMask';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import { simplifyPolyline, traceBinaryOutline } from '@makeit-pod/core/shared/geometry/alphaTrace';
import { getRasterizedVector, resolveVectorRasterSize } from '@/lib/artwork/vectorRasterize';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';

export type MaskClipFunc = (context: unknown) => void;

/** API tối thiểu của Konva Context dùng để vẽ clip path. */
type ClipContext = {
  beginPath: () => void;
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  closePath: () => void;
  clip: () => void;
};

/** Trace 1 lần cho mỗi alpha canvas (pointer identity của raster là bất biến). */
const outlineCache = new WeakMap<HTMLCanvasElement, Point[] | null>();

/** raster → alpha (toAlphaMask trả `null` khi đã có alpha → dùng nguyên raster). */
const alphaCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

export function getAlphaFromRaster(raster: HTMLCanvasElement): HTMLCanvasElement {
  let alpha = alphaCache.get(raster);
  if (!alpha) {
    alpha = toAlphaMask(raster) ?? raster;
    alphaCache.set(raster, alpha);
  }
  return alpha;
}

function outlineFromAlpha(alpha: HTMLCanvasElement): Point[] | null {
  const cached = outlineCache.get(alpha);
  if (cached !== undefined) return cached;

  let outline: Point[] | null = null;
  try {
    const ctx = alpha.getContext('2d');
    const data = ctx ? ctx.getImageData(0, 0, alpha.width, alpha.height).data : null;
    if (data) {
      const { width } = alpha;
      outline = traceBinaryOutline({
        width,
        height: alpha.height,
        occupied: (x, y) => data[(y * width + x) * 4 + 3] >= 128,
      });
    }
  } catch {
    // Tainted canvas — không trace được, bỏ clip (fail-safe)
  }
  outlineCache.set(alpha, outline);
  return outline;
}

/**
 * Map outline (raster corner coords) sang toạ độ BOX của mask group —
 * raster luôn được kéo giãn lấp đầy box (`preserveAspectRatio=none`).
 */
function mapOutlineToBox(
  outline: Point[],
  alpha: HTMLCanvasElement,
  boxWidth: number,
  boxHeight: number,
): Point[] {
  const scaleX = boxWidth / alpha.width;
  const scaleY = boxHeight / alpha.height;
  return outline.map((p) => ({ x: p.x * scaleX, y: p.y * scaleY }));
}

/**
 * Alpha raster của mask base → clipFunc vẽ outline trong toạ độ BOX của mask
 * group (raster luôn được kéo giãn lấp đầy box — `preserveAspectRatio=none`).
 */
export function buildClipFuncFromAlpha(
  alpha: HTMLCanvasElement,
  boxWidth: number,
  boxHeight: number,
): MaskClipFunc | null {
  const outline = outlineFromAlpha(alpha);
  if (!outline || outline.length < 3) return null;
  if (boxWidth <= 0 || boxHeight <= 0) return null;

  // RDP nén bậc thang anti-alias (6478 điểm → vài trăm) — clip vẽ nhanh, mép gọn.
  const boxPts = simplifyPolyline(mapOutlineToBox(outline, alpha, boxWidth, boxHeight), 1);

  return (context: unknown) => {
    const ctx = context as ClipContext | null | undefined;
    if (!ctx) return;
    if (typeof ctx.beginPath !== 'function' || typeof ctx.clip !== 'function') return;
    try {
      ctx.beginPath();
      const first = boxPts[0];
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < boxPts.length; i++) {
        ctx.lineTo(boxPts[i].x, boxPts[i].y);
      }
      ctx.closePath();
      ctx.clip();
    } catch {
      // Không clip thà hơn vẽ sai vùng
    }
  };
}

/** Lấy alpha + outline của mask base (sync từ raster cache của `vectorRasterize`). */
function getMaskGeometry(
  group: ArtworkObjectLayer,
): { alpha: HTMLCanvasElement; outline: Point[] } | null {
  const base = getMaskBaseLayer(group);
  if (!base || !isArtworkVectorLayer(base) || !base.src) return null;

  const { pixelWidth, pixelHeight } = resolveVectorRasterSize(base.width, base.height, 1);
  const raster = getRasterizedVector({
    src: base.src,
    colorMode: base.colorMode,
    fill: base.fill,
    pixelWidth,
    pixelHeight,
  });
  if (!raster) return null;

  const alpha = getAlphaFromRaster(raster);
  const outline = outlineFromAlpha(alpha);
  if (!outline || outline.length < 3) return null;
  return { alpha, outline };
}

/**
 * Outline của mask base (toạ độ BOX của mask group, đã RDP nén) — dùng cho
 * `MaskContentClipContext`: child render qua ArtworkLayerFrame vẽ mask path
 * trong contentClipFunc nên content bị cắt theo shape, còn chrome (selection
 * frame) nằm ngoài content clip.
 */
export function getMaskClipOutline(group: ArtworkObjectLayer): Point[] | null {
  const geometry = getMaskGeometry(group);
  if (!geometry) return null;
  const { alpha, outline } = geometry;
  if (group.width <= 0 || group.height <= 0) return null;
  const boxPts = simplifyPolyline(mapOutlineToBox(outline, alpha, group.width, group.height), 1);
  return boxPts.length >= 3 ? boxPts : null;
}

/**
 * Bounding box (BOX coords) của vùng shape mask — dùng để đặt layer con vào
 * TRUNG TÂM vùng shape khi thêm vào mask stack (nếu đặt ở layout coords/top-left,
 * children nằm ngoài hình mask ⇒ bị clip hết, nhìn như "biến mất").
 */
export function getMaskClipBBox(
  group: ArtworkObjectLayer,
): { x: number; y: number; width: number; height: number } | null {
  const geometry = getMaskGeometry(group);
  if (!geometry) return null;
  if (group.width <= 0 || group.height <= 0) return null;
  const boxPts = mapOutlineToBox(geometry.outline, geometry.alpha, group.width, group.height);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of boxPts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * SYNC (không hook): clipFunc cho mask group — đọc raster từ cache của
 * `vectorRasterize` (mask đã hiển thị 1 lần là cache sẵn). Dùng cho
 * entered-overlay khi đang edit child. Trả null nếu raster chưa sẵn sàng.
 */
export function getMaskClipFuncFromLayer(group: ArtworkObjectLayer): MaskClipFunc | null {
  const geometry = getMaskGeometry(group);
  if (!geometry) return null;
  return buildClipFuncFromAlpha(geometry.alpha, group.width, group.height);
}
