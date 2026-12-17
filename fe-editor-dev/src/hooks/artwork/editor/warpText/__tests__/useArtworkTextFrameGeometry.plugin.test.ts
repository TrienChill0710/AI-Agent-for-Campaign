import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { getTextLayerFramePadding } from '@makeit-pod/core/artwork/layers/text/textFrame';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);

function warped(type: string): ArtworkTextLayer {
  const warp = artworkTextWarps
    .get(type)
    ?.insertion.buildWarp({ x: 0, y: 0, width: 300, height: 120 }) as ArtworkTextWarp;
  return createDefaultArtworkTextLayer({
    x: 100,
    y: 200,
    zCoordinate: 0,
    warp,
    warps: artworkTextWarps,
  });
}

function geometry(layer: ArtworkTextLayer, isEditing = false) {
  const { result } = renderHook(() =>
    useArtworkTextFrameGeometry({
      layer,
      isEditing,
      distortEditSize: isEditing ? { width: 150, height: 40 } : null,
      measuredSize: { width: 210, height: 90 },
      warpBounds: { x: 4, y: 6 },
    }),
  );
  return result.current;
}

describe('useArtworkTextFrameGeometry — warp plugins', () => {
  it('frames an envelope warp around its measured ink, like the built-in envelopes', () => {
    const layer = warped('acme.bulge');
    const pad = getTextLayerFramePadding(artworkTextWarps, layer);
    const g = geometry(layer);

    expect(g.supportsBoxChrome).toBe(true);
    expect(g.frameWidth).toBe(210 + pad.left + pad.right);
    expect(g.frameHeight).toBe(90 + pad.top + pad.bottom);
    // Core places the ink at (x, y + font / 2) whatever its bounds (bake, selection bounds).
    expect(g.frameShiftX).toBe(4);
    expect(g.frameShiftY).toBe(6 + layer.font.size / 2);
    expect(g.frameX).toBe(100 - pad.left + 4);
  });

  it('follows the typed text while an envelope warp is edited', () => {
    const layer = warped('acme.bulge');
    const pad = getTextLayerFramePadding(artworkTextWarps, layer);

    expect(geometry(layer, true).frameWidth).toBe(150 + pad.left + pad.right);
  });

  it('frames a payload warp by the box its payload defines, with box chrome', () => {
    // A stored box that lags behind the payload: the payload's box wins.
    const layer = { ...warped('acme.ring'), width: 999, height: 777 };
    const def = artworkTextWarps.get('acme.ring');
    const frame = def?.frameSize?.(layer.warp.payload as never);
    const pad = getTextLayerFramePadding(artworkTextWarps, layer);
    const g = geometry(layer);

    expect(g.supportsBoxChrome).toBe(true);
    expect(g.frameWidth).toBe((frame?.width ?? 0) + pad.left + pad.right);
    expect(g.frameHeight).toBe((frame?.height ?? 0) + pad.top + pad.bottom);
    expect(g.frameShiftX).toBe(0);
    expect(g.frameShiftY).toBe(0);
  });
});
