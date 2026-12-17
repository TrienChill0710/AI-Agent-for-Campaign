import type { CSSProperties } from 'react';
import { getSkewFrameCorners } from '@makeit-pod/core/mockup/transform/skewFrame';

export interface PrintAreaToolbarGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  skewX?: number;
  skewY?: number;
}

export const TOOLBAR_GAP = 36; // Chốt 100px theo yêu cầu của user
const TOOLBAR_HEIGHT = 48;
// const SAFE_PADDING = 12;

function getSceneCorners(geometry: PrintAreaToolbarGeometry) {
  const rad = (geometry.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const corners = getSkewFrameCorners(geometry.width, geometry.height, {
    scaleX: geometry.scaleX,
    scaleY: geometry.scaleY,
    skewX: geometry.skewX ?? 0,
    skewY: geometry.skewY ?? 0,
  });

  return corners.map(({ x, y }) => ({
    x: geometry.left + x * cos - y * sin,
    y: geometry.top + x * sin + y * cos,
  }));
}

/** The frame around several print areas, turned by `rotation` like the group transformer. */
export function computeGroupToolbarGeometry(
  items: PrintAreaToolbarGeometry[],
  rotation: number,
): PrintAreaToolbarGeometry {
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const along = items.flatMap(getSceneCorners).map(({ x, y }) => ({
    u: x * cos + y * sin,
    v: y * cos - x * sin,
  }));
  const minU = Math.min(...along.map((p) => p.u));
  const minV = Math.min(...along.map((p) => p.v));

  return {
    left: minU * cos - minV * sin,
    top: minU * sin + minV * cos,
    width: Math.max(...along.map((p) => p.u)) - minU,
    height: Math.max(...along.map((p) => p.v)) - minV,
    rotation,
    scaleX: 1,
    scaleY: 1,
  };
}

export function computePrintAreaToolbarStyle(
  geometry: PrintAreaToolbarGeometry,
  scale: number,
  containerHeight?: number,
): CSSProperties {
  const sceneCorners = getSceneCorners(geometry);

  const minX = Math.min(...sceneCorners.map((c) => c.x));
  const maxX = Math.max(...sceneCorners.map((c) => c.x));
  const minY = Math.min(...sceneCorners.map((c) => c.y));
  const maxY = Math.max(...sceneCorners.map((c) => c.y));

  const cx = ((minX + maxX) / 2) * scale;

  // Quyết định hiển thị trên hay dưới. Ưu tiên trên theo yêu cầu của user.
  // Chỉ lật xuống dưới nếu phía trên quá chật (image sát mép trên) VÀ phía dưới có đủ chỗ.
  let showBelow = minY * scale < 20;

  // Nếu hiển thị bên dưới mà lại bị tràn khỏi cạnh dưới container, quay lại hiển thị bên trên.
  if (
    showBelow &&
    containerHeight &&
    maxY * scale + TOOLBAR_GAP + TOOLBAR_HEIGHT > containerHeight
  ) {
    showBelow = false;
  }

  if (showBelow) {
    return {
      position: 'absolute',
      left: cx,
      top: maxY * scale + TOOLBAR_GAP,
      transform: 'translateX(-50%)',
      zIndex: 10,
    };
  }

  // Hiển thị bên trên (Above)
  // Tính toán vị trí top sao cho bottom của toolbar cách top của image một khoảng TOOLBAR_GAP.
  // Chúng ta không ghim (clamp) nữa để tránh việc toolbar bị "dính" vào image khi image di chuyển lên sát mép trên.
  const idealBottom = minY * scale - TOOLBAR_GAP;

  return {
    position: 'absolute',
    left: cx,
    top: idealBottom,
    transform: 'translateX(-50%) translateY(-100%)',
    zIndex: 10,
  };
}
