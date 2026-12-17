import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { warpStrategies, warpStrategyFor } from '../warpStrategies';

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);

const emptyGeometry = {
  glyphs: [],
  lineRanges: [],
  paths: [],
  bounds: { x: 0, y: 0, width: 0, height: 0 },
  metrics: {},
} as never;
const meta = { textArcSpan: 0, naturalArcSpan: 0, arcMidOffset: 0, boundsX: 0, boundsY: 0 };

describe('warpStrategyFor', () => {
  it('gives a built-in warp its own strategy', () => {
    expect(warpStrategyFor('circle')).toBe(warpStrategies.circle);
    expect(warpStrategyFor('none')).toBe(warpStrategies.none);
  });

  it('draws a warp plugin through its definition, without fast paths', () => {
    const layer = createDefaultArtworkTextLayer({
      x: 0,
      y: 0,
      zCoordinate: 0,
      warp: { type: 'acme.bulge', payload: { amount: 0.5 } },
      warps: artworkTextWarps,
    });
    const strategy = warpStrategyFor('acme.bulge');

    expect(strategy.applyWarp(emptyGeometry, layer, meta).geometry).toBe(emptyGeometry);
    expect(strategy.buildFastPath({ layer } as never)).toBeNull();
    expect(strategy.isResizing(layer)).toBe(false);
    expect(strategy.resizeGeometry(layer)).toBeNull();
  });
});
