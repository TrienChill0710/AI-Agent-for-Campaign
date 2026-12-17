import { describe, expect, it } from 'vitest';
import type { ArtworkTextDistortWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  distortMaxHeight,
  fitDistortTextareaHeight,
} from '@/lib/artwork/warpText/distort/distortTextarea';

/** A flat (un-warped) mesh: rectangle [0..W]x[0..H], all bezier handles zeroed. */
function flatMesh(w: number, h: number): ArtworkTextDistortWarpPayload {
  const zero = { x: 0, y: 0 };
  return {
    topLeft: { x: 0, y: 0 },
    topRight: { x: w, y: 0 },
    bottomLeft: { x: 0, y: h },
    bottomRight: { x: w, y: h },
    topMid: { point: { x: w / 2, y: 0 }, handleIn: { ...zero }, handleOut: { ...zero } },
    bottomMid: { point: { x: w / 2, y: h }, handleIn: { ...zero }, handleOut: { ...zero } },
  };
}

/** Minimal distort-text layer for geometry maths. */
function distortLayer(
  payload: ArtworkTextDistortWarpPayload,
  extra: Partial<ArtworkTextLayer> = {},
): ArtworkTextLayer {
  return {
    warp: { type: 'distort', payload },
    width: 200,
    yCoordinate: 0,
    font: { size: 40 },
    ...extra,
  } as unknown as ArtworkTextLayer;
}

// US-07B AC7 / EC-08 — typing height is clamped to the layout boundary.
describe('distortMaxHeight (US-07B AC7/EC-08)', () => {
  it('clamps to the distance from the layer top to the board bottom', () => {
    const layer = distortLayer(flatMesh(200, 80), {
      yCoordinate: 300,
      font: { size: 40 } as never,
    });
    // board 1000 tall, layer top at y=300 → max height 700.
    expect(distortMaxHeight(layer, 1000)).toBe(700);
  });

  it('never goes below the font size (avoids zero/negative height)', () => {
    // Layer sits past the board bottom → boardHeight - y is negative → font size wins.
    const layer = distortLayer(flatMesh(200, 80), {
      yCoordinate: 1200,
      font: { size: 40 } as never,
    });
    expect(distortMaxHeight(layer, 1000)).toBe(40);
  });
});

// US-07B — textarea auto-grows with content but is capped at distortMaxHeight.
describe('fitDistortTextareaHeight (US-07B)', () => {
  /** A fake textarea exposing a fixed scrollHeight and a writable style.height. */
  function fakeTextarea(scrollHeight: number): HTMLTextAreaElement {
    return { scrollHeight, style: { height: '' } } as unknown as HTMLTextAreaElement;
  }

  it('uses scrollHeight when it fits under the cap', () => {
    const layer = distortLayer(flatMesh(200, 80), { yCoordinate: 0, font: { size: 40 } as never });
    const el = fakeTextarea(120);
    expect(fitDistortTextareaHeight(el, layer, 1000)).toBe(120);
    expect(el.style.height).toBe('120px');
  });

  it('caps at distortMaxHeight when content overflows the layout', () => {
    const layer = distortLayer(flatMesh(200, 80), {
      yCoordinate: 900,
      font: { size: 40 } as never,
    });
    // max height = 1000 - 900 = 100; scrollHeight 500 is clamped to 100.
    const el = fakeTextarea(500);
    expect(fitDistortTextareaHeight(el, layer, 1000)).toBe(100);
    expect(el.style.height).toBe('100px');
  });
});
