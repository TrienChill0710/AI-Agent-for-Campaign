import type { BoundsPatch } from '@/lib/artwork/applyLayerBounds';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { boxCenter, orientedBox, type RotatedRect } from '@makeit-pod/core/shared/geometry/bounds';
import {
  padSelectionFrame,
  type SelectionRawBounds,
} from '@makeit-pod/core/artwork/queries/selectionBounds';
import { type Point, rotatePoint } from '@makeit-pod/core/shared/geometry/point';
import type Konva from 'konva';

export const CORNER_HANDLE_RADIUS = 12 / 2;
export const MIN_GROUP_DIMENSION = 12;
export const ARTWORK_OBJECT_CHROME_GREEN = '#17C964';

export type CornerAnchor = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export const OPPOSITE_CORNER: Record<CornerAnchor, CornerAnchor> = {
  'top-left': 'bottom-right',
  'top-right': 'bottom-left',
  'bottom-left': 'top-right',
  'bottom-right': 'top-left',
};

export type Box = RotatedRect;

export type LayoutGroup = {
  layoutId: string;
  layers: SelectionRawBounds[];
  layerById: Map<string, SelectableArtworkLayer>;
  offset: Point;
  box: Box;
};

export type ContainedLayoutSnapshot = {
  id: string;
  startX: number;
  startY: number;
};

export type GestureSnapshot = {
  box: Box;
  anchor: CornerAnchor | null;
  pointer: Point;
  pointerOffset: Point;
  pointerTransform: Konva.Transform | null;
  pivot: Point;
  pivotLocal: Point;
  diagUnit: Point;
  diagLen: number;
  startAngle: number;
  groups: LayoutGroup[];
  primaryLayoutId: string;
  rotationPivot: Point;
  objectRootRotation: number | null;
  objectRootLayerStart: SelectableArtworkLayer | null;
  containedLayouts: ContainedLayoutSnapshot[];
};

export type ChromeVariant = 'multi' | 'object';

export type ChromePointerTransform = Konva.Transform | null;

export function cornerPoint(box: Box, anchor: CornerAnchor, pivot: Point = boxCenter(box)): Point {
  const center = boxCenter(box);
  const sx = anchor.endsWith('left') ? -1 : 1;
  const sy = anchor.startsWith('top') ? -1 : 1;
  const unrotated = {
    x: center.x + (sx * box.width) / 2,
    y: center.y + (sy * box.height) / 2,
  };
  return rotatePoint(unrotated, pivot, (box.rotation * Math.PI) / 180);
}

/** Wrap `padSelectionFrame` with mesh‑offset correction for visual chrome box. */
export function visualPadded(
  s: SelectionRawBounds,
  x: number,
  y: number,
  extra?: Partial<RotatedRect>,
): RotatedRect {
  const mo = s.meshOffset ?? { x: 0, y: 0 };
  return padSelectionFrame({ ...s, x: x + mo.x, y: y + mo.y, ...extra });
}

export function isSameChromeBox(a: Box | null, b: Box | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.rotation === b.rotation
  );
}

export function buildChromeBox(
  frames: readonly RotatedRect[],
  rotation: number,
  variant: ChromeVariant,
): Box | null {
  const box = orientedBox(frames, variant === 'object' ? 0 : rotation);
  return box ? { ...box, rotation } : null;
}

export type PendingWrite = {
  group: LayoutGroup;
  layer: SelectableArtworkLayer;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type { BoundsPatch };
