import {
  aboutCentre,
  circlePath,
  composeMat2D,
  type PathCommand,
  roundedRectPath,
  scaleMat2D,
  ShapeIcon,
  shapeIconUnitPath,
  transformPath,
  translateMat2D,
} from '@makeit-pod/core/artwork/plugin/api';
import { CalCheckmarkShape } from '../engine/calendar.enum';

const ICON: Partial<Record<CalCheckmarkShape, ShapeIcon>> = {
  [CalCheckmarkShape.HEART]: ShapeIcon.HEART,
  [CalCheckmarkShape.STAR]: ShapeIcon.STAR,
  [CalCheckmarkShape.DROPLET]: ShapeIcon.DROPLET,
  [CalCheckmarkShape.QUATREFOIL]: ShapeIcon.QUATREFOIL,
  [CalCheckmarkShape.SCALLOPED_SEAL]: ShapeIcon.SCALLOPED_SEAL,
  [CalCheckmarkShape.SPARKLE]: ShapeIcon.SPARKLE,
  [CalCheckmarkShape.SPIKY_STAR]: ShapeIcon.SPIKY_STAR,
  [CalCheckmarkShape.DIAMOND]: ShapeIcon.DIAMOND,
};

const ROUNDED_SQUARE_RADIUS = 0.25;

export function checkmarkUnitPath(shape: CalCheckmarkShape): PathCommand[] {
  if (shape === CalCheckmarkShape.ROUNDED_SQUARE)
    return roundedRectPath(1, 1, ROUNDED_SQUARE_RADIUS);
  const icon = ICON[shape];
  return (icon && shapeIconUnitPath(icon)) ?? circlePath(0.5, 0.5, 0.5);
}

export function checkmarkPath(
  shape: CalCheckmarkShape,
  cx: number,
  cy: number,
  width: number,
  height: number = width,
  rotation = 0,
): PathCommand[] {
  const corner =
    shape === CalCheckmarkShape.PILL
      ? Math.min(width, height) / 2
      : shape === CalCheckmarkShape.ROUNDED_SQUARE
        ? Math.min(width, height) * ROUNDED_SQUARE_RADIUS
        : null;
  const placed =
    corner !== null
      ? transformPath(
          roundedRectPath(width, height, corner),
          translateMat2D(cx - width / 2, cy - height / 2),
        )
      : transformPath(
          checkmarkUnitPath(shape),
          composeMat2D(translateMat2D(cx - width / 2, cy - height / 2), scaleMat2D(width, height)),
        );
  return rotation ? transformPath(placed, aboutCentre(cx, cy, rotation, false, false)) : placed;
}

export const checkmarkScale = (size: number) => 0.5 + (0.8 * size) / 100;

export function textOnMark(markColor: string, textColor: string): string {
  const hex = markColor.replace('#', '');
  const full =
    hex.length <= 4
      ? hex
          .slice(0, 3)
          .split('')
          .map((c) => c + c)
          .join('')
      : hex.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.5 ? '#FFFFFF' : textColor;
}
