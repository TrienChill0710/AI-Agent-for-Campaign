import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { printAreaSlotGeometry } from '@makeit-pod/core/mockup/transform/printAreaTransform';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import { applyHomography } from '@makeit-pod/core/shared/geometry/homography';
import { drawArtworkToPrintAreaCanvas } from './drawArtworkToPrintAreaCanvas';

const GRID = 24;
const SEAM_BLEED = 0.35;

interface Pt {
  x: number;
  y: number;
}

function drawTriangle(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  from: [Pt, Pt, Pt],
  to: [Pt, Pt, Pt],
) {
  const [s0, s1, s2] = from;
  const [d0, d1, d2] = to;
  const det = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
  if (Math.abs(det) < 1e-9) return;
  const a = ((d1.x - d0.x) * (s2.y - s0.y) - (d2.x - d0.x) * (s1.y - s0.y)) / det;
  const b = ((d1.y - d0.y) * (s2.y - s0.y) - (d2.y - d0.y) * (s1.y - s0.y)) / det;
  const c = ((d2.x - d0.x) * (s1.x - s0.x) - (d1.x - d0.x) * (s2.x - s0.x)) / det;
  const d = ((d2.y - d0.y) * (s1.x - s0.x) - (d1.y - d0.y) * (s2.x - s0.x)) / det;
  const e = d0.x - a * s0.x - c * s0.y;
  const f = d0.y - b * s0.x - d * s0.y;

  const cx = (d0.x + d1.x + d2.x) / 3;
  const cy = (d0.y + d1.y + d2.y) / 3;
  const bleed = ([p]: [Pt]) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const length = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / length) * SEAM_BLEED, y: p.y + (dy / length) * SEAM_BLEED };
  };
  const [p0, p1, p2] = [bleed([d0]), bleed([d1]), bleed([d2])];

  context.save();
  context.beginPath();
  context.moveTo(p0.x, p0.y);
  context.lineTo(p1.x, p1.y);
  context.lineTo(p2.x, p2.y);
  context.closePath();
  context.clip();
  context.transform(a, b, c, d, e, f);
  context.drawImage(source, 0, 0);
  context.restore();
}

export function drawPerspectiveArtwork(
  context: CanvasRenderingContext2D,
  printArea: PrintAreaData,
  transform: CampaignArtworkTransform,
  image: CanvasImageSource,
  pixelRatio: number,
): boolean {
  const geometry = printAreaSlotGeometry(printArea);
  if (geometry.mode !== 'perspective') return false;

  const density = Math.max(1, pixelRatio);
  const source = document.createElement('canvas');
  source.width = Math.max(1, Math.round(printArea.width * density));
  source.height = Math.max(1, Math.round(printArea.height * density));
  const sourceContext = source.getContext('2d');
  if (!sourceContext) return false;
  sourceContext.scale(density, density);
  sourceContext.beginPath();
  sourceContext.rect(0, 0, printArea.width, printArea.height);
  sourceContext.clip();
  drawArtworkToPrintAreaCanvas(sourceContext, transform, image);

  const sample = (u: number, v: number): [Pt, Pt] => [
    { x: u * source.width, y: v * source.height },
    applyHomography(geometry.transform, { x: u * geometry.width, y: v * geometry.height }),
  ];
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      const [s00, d00] = sample(col / GRID, row / GRID);
      const [s10, d10] = sample((col + 1) / GRID, row / GRID);
      const [s11, d11] = sample((col + 1) / GRID, (row + 1) / GRID);
      const [s01, d01] = sample(col / GRID, (row + 1) / GRID);
      drawTriangle(context, source, [s00, s10, s11], [d00, d10, d11]);
      drawTriangle(context, source, [s00, s11, s01], [d00, d11, d01]);
    }
  }
  return true;
}
