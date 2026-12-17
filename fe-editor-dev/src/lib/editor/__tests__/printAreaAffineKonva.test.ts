import Konva from 'konva';
import { describe, expect, it } from 'vitest';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import {
  effectiveSkewRotation,
  effectiveSkewScaleY,
} from '@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry';
import { printAreaAffine } from '@makeit-pod/core/mockup/transform/printAreaTransform';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';

// The mockup spec places a print area with `printAreaAffine`; the editor with a Konva group.
// They must be the same matrix, or the spec draws the slot somewhere else.

function konvaMatrix(data: PrintAreaData) {
  const group = new Konva.Group({
    x: data.left,
    y: data.top,
    rotation: effectiveSkewRotation(data),
    scaleX: data.scaleX,
    scaleY: effectiveSkewScaleY(data),
    skewX: skewDegToKonva(data.skewX),
    skewY: skewDegToKonva(data.skewY),
  });
  return group.getTransform().getMatrix();
}

const base: PrintAreaData = {
  id: 'pa',
  name: 'Print area',
  zone: 'front',
  shape: 'rectangle',
  left: 120,
  top: 80,
  width: 300,
  height: 200,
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

describe('printAreaAffine', () => {
  it.each([
    ['moved', {}],
    ['rotated', { rotation: 33 }],
    ['skewed', { skewX: 12, skewY: -7 }],
    ['flipped and scaled', { scaleX: -1, scaleY: 0.75 }],
    ['skew preset', { rotation: 5, skewPresetRotate: 20, skewPresetScaleY: 0.6, skewX: 15 }],
  ] as const)('equals the Konva group transform: %s', (_label, patch) => {
    const data = { ...base, ...patch } as PrintAreaData;
    const ours = printAreaAffine(data);
    for (const [index, value] of konvaMatrix(data).entries()) {
      expect(ours[index]).toBeCloseTo(value, 9);
    }
  });
});
