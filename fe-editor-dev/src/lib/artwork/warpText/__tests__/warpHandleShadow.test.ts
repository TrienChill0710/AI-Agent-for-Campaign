import Konva from 'konva';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { WARP_HANDLE_SHADOW } from '@/lib/artwork/warpText/warpHandleShadow';

// A warp handle as the overlays build it: filled, stroked and shadowed.
const handleProps = { fill: '#dbeafe', stroke: '#3b82f6', strokeWidth: 1.2, shadowBlur: 4 };

// jsdom has no 2D canvas, which Konva only needs here to pick each shape's hit color.
let hitColor = 0;
const hitColorSpy = vi.spyOn(Konva.Util, 'getHitColor');
beforeAll(() => {
  hitColorSpy.mockImplementation(() => `#${(++hitColor).toString(16).padStart(6, '0')}`);
});
afterAll(() => hitColorSpy.mockRestore());

describe('WARP_HANDLE_SHADOW', () => {
  it('keeps a shadowed handle off the stage-sized buffer canvas', () => {
    // Guards Konva 10.2's draw rule (lib/Shape.js `_useBufferCanvas`): a filled + stroked
    // shape whose stroke casts a shadow is drawn through a buffer canvas the size of the
    // stage, blurred once per handle on every knot-drag frame. Recheck on a Konva upgrade.
    const knot = new Konva.Circle({ radius: 7, ...handleProps, ...WARP_HANDLE_SHADOW });
    const diamond = new Konva.RegularPolygon({
      sides: 4,
      radius: 6,
      ...handleProps,
      ...WARP_HANDLE_SHADOW,
    });

    expect(knot._useBufferCanvas()).toBe(false);
    expect(diamond._useBufferCanvas()).toBe(false);
  });

  it('still casts the shadow', () => {
    const knot = new Konva.Circle({ radius: 7, ...handleProps, ...WARP_HANDLE_SHADOW });

    expect(knot.hasShadow()).toBe(true);
  });
});
