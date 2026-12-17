import type {
  PrintAreaData,
  PrintAreaShape,
  PrintAreaZone,
} from '@makeit-pod/core/mockup/model/mockup';
import type { Point } from '@makeit-pod/core/shared/geometry/point';
import {
  DEFAULT_PRINT_AREA_HEIGHT,
  DEFAULT_PRINT_AREA_WIDTH,
} from '@makeit-pod/core/mockup/model/defaults';

export const createDefaultPrintArea = (
  id: string,
  canvasWidth: number,
  canvasHeight: number,
  options?: {
    name?: string;
    zone?: PrintAreaZone;
    shape?: PrintAreaShape;
    points?: Point[];
    left?: number;
    top?: number;
    width?: number;
    height?: number;
  },
): PrintAreaData => {
  const defaultWidth = options?.width ?? DEFAULT_PRINT_AREA_WIDTH;
  const defaultHeight = options?.height ?? DEFAULT_PRINT_AREA_HEIGHT;

  return {
    id,
    name: options?.name ?? `Print Area`,
    zone: options?.zone ?? 'front',
    shape: options?.shape ?? 'rectangle',
    points: options?.points,
    left: options?.left ?? (canvasWidth - defaultWidth) / 2,
    top: options?.top ?? (canvasHeight - defaultHeight) / 2,
    width: defaultWidth,
    height: defaultHeight,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    skewX: 0,
    skewY: 0,
    opacity: 100,
    blendingMode: 'normal',
    artworkPlacement: 'center',
    artworkFillMode: 'fill',
    visible: true,
    locked: false,
  };
};

export const ZONE_NAMES: Record<PrintAreaZone, string> = {
  front: 'Front',
  back: 'Back',
  'left-sleeve': 'Left sleeve',
  'right-sleeve': 'Right sleeve',
  collar: 'Collar',
  custom: 'Custom',
};
