import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
  hasPrintAreaPerspective,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { printAreaSlotGeometry } from '@makeit-pod/core/mockup/transform/printAreaTransform';
import { applyHomography, boxQuad } from '@makeit-pod/core/shared/geometry/homography';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import type { CampaignSlotArea } from './campaignSlotAreas';

type SlotMatrix = readonly [number, number, number, number, number, number];

interface SlotPoint {
  x: number;
  y: number;
}

function slotMatrix({ area, printArea }: CampaignSlotArea): SlotMatrix {
  const rotation = ((printArea ? effectiveSkewRotation(printArea) : 0) * Math.PI) / 180;
  const scaleX = printArea?.scaleX ?? 1;
  const scaleY = printArea ? effectiveSkewScaleY(printArea) : 1;
  const skewX = skewDegToKonva(printArea?.skewX ?? 0);
  const skewY = skewDegToKonva(printArea?.skewY ?? 0);
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const m11 = cos - sin * skewY;
  const m12 = sin + cos * skewY;
  const m21 = cos * skewX - sin;
  const m22 = sin * skewX + cos;
  return [m11 * scaleX, m12 * scaleX, m21 * scaleY, m22 * scaleY, area.x, area.y];
}

const hasPerspective = ({ printArea }: CampaignSlotArea) =>
  !!printArea && hasPrintAreaPerspective(printArea);

export function slotCorners(slot: CampaignSlotArea): SlotPoint[] {
  if (slot.printArea && hasPerspective(slot)) {
    const { width, height, transform } = printAreaSlotGeometry(slot.printArea);
    return boxQuad(width, height).map((corner) => applyHomography(transform, corner));
  }
  const [a, b, c, d, e, f] = slotMatrix(slot);
  const { width, height } = slot.area;
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ].map(({ x, y }) => ({ x: a * x + c * y + e, y: b * x + d * y + f }));
}

export function slotBounds(slot: CampaignSlotArea) {
  const corners = slotCorners(slot);
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

export function slotPatternBox(slot: CampaignSlotArea) {
  if (!hasPerspective(slot)) {
    const [a, b, c, d, e, f] = slotMatrix(slot);
    return {
      width: slot.area.width,
      height: slot.area.height,
      transform: `matrix(${a}, ${b}, ${c}, ${d}, ${e}, ${f})`,
    };
  }
  const { left, top, width, height } = slotBounds(slot);
  return { width, height, transform: `translate(${left}px, ${top}px)` };
}

export function slotCenter(slot: CampaignSlotArea): SlotPoint {
  const corners = slotCorners(slot);
  return {
    x: corners.reduce((sum, corner) => sum + corner.x, 0) / corners.length,
    y: corners.reduce((sum, corner) => sum + corner.y, 0) / corners.length,
  };
}

export function slotMinSide(slot: CampaignSlotArea): number {
  const [a, b, c, d] = slotMatrix(slot);
  const { width, height } = slot.area;
  return Math.min(Math.hypot(a, b) * width, Math.hypot(c, d) * height);
}
