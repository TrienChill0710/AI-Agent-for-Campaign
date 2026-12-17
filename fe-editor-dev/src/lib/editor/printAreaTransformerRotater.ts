export type PrintAreaRotaterCornerUi = { x: number; y: number };

export type PrintAreaRotaterCornersUi = {
  tl: PrintAreaRotaterCornerUi;
  topR: PrintAreaRotaterCornerUi;
  br: PrintAreaRotaterCornerUi;
  bl: PrintAreaRotaterCornerUi;
  bc: PrintAreaRotaterCornerUi;
};

/**
 * Vuông góc với cạnh local bottom (bl→br), chọn nhánh hướng **ra ngoài** khỏi tâm tứ giác
 * (cùng phía với vector centroid → bc). Khi flip ngang/dọc, +π/2 cố định có thể chỉ vào trong.
 */
export function printAreaRotaterOutwardAngleRad(c: PrintAreaRotaterCornersUi): number {
  const cx = (c.tl.x + c.topR.x + c.br.x + c.bl.x) / 4;
  const cy = (c.tl.y + c.topR.y + c.br.y + c.bl.y) / 4;
  const toBcX = c.bc.x - cx;
  const toBcY = c.bc.y - cy;
  const botAngRad = Math.atan2(c.br.y - c.bl.y, c.br.x - c.bl.x);
  let perpAng = botAngRad + Math.PI / 2;
  const dot = Math.cos(perpAng) * toBcX + Math.sin(perpAng) * toBcY;
  if (dot < 0) perpAng += Math.PI;
  return perpAng;
}
