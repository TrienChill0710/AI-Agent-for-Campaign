/** Góc cơ sở (deg) theo tên anchor Konva Transformer — dùng với rotation node để ra cursor resize đúng hướng. */
export const PRINT_AREA_ANCHOR_BASE_ANGLES_DEG: Record<string, number> = {
  'top-left': -45,
  'top-center': 0,
  'top-right': 45,
  'middle-right': -90,
  'middle-left': 90,
  'bottom-left': -135,
  'bottom-center': 180,
  'bottom-right': 135,
};

export function getPrintAreaResizeCursor(anchorName: string, nodeRotationDeg: number): string {
  if (anchorName === 'rotater') return 'crosshair';
  const baseAngle = PRINT_AREA_ANCHOR_BASE_ANGLES_DEG[anchorName] ?? 0;
  const angle = (((nodeRotationDeg + baseAngle) % 360) + 360) % 360;
  if (angle >= 337.5 || angle < 22.5) return 'ns-resize';
  if (angle < 67.5) return 'nesw-resize';
  if (angle < 112.5) return 'ew-resize';
  if (angle < 157.5) return 'nwse-resize';
  if (angle < 202.5) return 'ns-resize';
  if (angle < 247.5) return 'nesw-resize';
  if (angle < 292.5) return 'ew-resize';
  return 'nwse-resize';
}
