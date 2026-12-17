import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { planDistortReset } from '@/lib/artwork/warpText/distort/distortReset';
import { clearMeshWarpMeasure, setMeshWarpMeasure } from '@/lib/artwork/warpText/meshWarpMeasure';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

const inserted = defaultDistortPoints(360, 120);

function bentDistortLayer(): ArtworkTextLayer {
  return {
    ...createDefaultArtworkTextLayer({
      warps: artworkTextWarps,
      id: 'text-1',
      x: 0,
      y: 0,
      zCoordinate: 1,
      warp: {
        type: 'distort',
        payload: {
          ...inserted,
          mode: 'transform',
          topMid: { ...inserted.topMid, point: { x: 180, y: -140 } },
        },
      },
    }),
    // The size it measured at while bent.
    width: 360,
    height: 200,
    rotation: 15,
  };
}

let registered: Parameters<typeof setMeshWarpMeasure>[1] | null = null;

afterEach(() => {
  clearMeshWarpMeasure('text-1', registered);
  registered = null;
});

describe('planDistortReset', () => {
  it('flattens the envelope and takes the size the flat text measures at', () => {
    registered = () => ({ width: 361, height: 121 });
    setMeshWarpMeasure('text-1', registered);

    expect(planDistortReset(bentDistortLayer())).toEqual({
      warp: { type: 'distort', payload: inserted },
      bounds: { width: 361, height: 121, rotation: 15 },
    });
  });

  it("falls back to the flat envelope's size when nothing measures the layer", () => {
    // The flat text fills its envelope edge to edge.
    expect(planDistortReset(bentDistortLayer())).toEqual({
      warp: { type: 'distort', payload: inserted },
      bounds: { width: 360, height: 120, rotation: 15 },
    });
  });

  it('leaves a layer without a distort warp alone', () => {
    const plain = createDefaultArtworkTextLayer({ id: 'text-2', x: 0, y: 0, zCoordinate: 1 });

    expect(planDistortReset(plain)).toBeNull();
  });
});
