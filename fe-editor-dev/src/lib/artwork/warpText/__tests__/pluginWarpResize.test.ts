import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { buildWarpResizeEdit } from '@/components/artwork/editor/panels/multi/warpResizeEdit';
import { resizeTextLayerBox } from '@/lib/artwork/applyLayerBounds';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { planPluginWarpFrameResize } from '@/lib/artwork/warpText/pluginWarpResize';

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);

function warped(type: string): ArtworkTextLayer {
  const warp = artworkTextWarps
    .get(type)
    ?.insertion.buildWarp({ x: 0, y: 0, width: 300, height: 120 }) as ArtworkTextWarp;
  const layer = createDefaultArtworkTextLayer({
    x: 10,
    y: 20,
    zCoordinate: 0,
    warp,
    warps: artworkTextWarps,
  });
  return { ...layer, width: 200, height: 80, font: { ...layer.font, size: 40 } };
}

describe('resizing a warp plugin', () => {
  it('drags the frame of an envelope warp: the box scales with the ink, the plan scales the font', () => {
    const layer = warped('acme.bulge');

    const edit = planPluginWarpFrameResize({
      layer,
      startContent: { width: 220, height: 100 },
      content: { width: 330, height: 150 },
    });

    expect(edit.bounds).toEqual({ width: 300, height: 120, rotation: layer.rotation });
    expect(edit.font?.size).toBe(60);
  });

  it('drags the frame of a payload warp through its own plan (fitToBox)', () => {
    const layer = warped('acme.ring');
    const plan = artworkTextWarps
      .get('acme.ring')
      ?.planResize(layer as never, { width: 300, height: 120, rotation: layer.rotation });

    const edit = planPluginWarpFrameResize({
      layer,
      startContent: { width: 200, height: 80 },
      content: { width: 300, height: 120 },
    });

    expect(edit.warp).toEqual(plan?.warp);
    expect(edit.font).toEqual(plan?.font);
  });

  it('types a size into the panel: the plan of the warp, not just the box', () => {
    const layer = warped('acme.bulge');
    const store = { resizeTextLayer: vi.fn(), updateTextBounds: vi.fn() };

    resizeTextLayerBox(store as never, 'board-1', layer, {
      width: 400,
      height: 160,
      rotation: layer.rotation,
    });

    expect(store.updateTextBounds).not.toHaveBeenCalled();
    expect(store.resizeTextLayer).toHaveBeenCalledWith(
      'board-1',
      layer.id,
      expect.objectContaining({ font: expect.objectContaining({ size: 80 }) }),
    );
  });

  it('resizes several layers from the panel through the plan of the warp', () => {
    const layer = warped('acme.bulge');

    expect(buildWarpResizeEdit(layer, 100, 40)).toEqual({
      bounds: { width: 100, height: 40, rotation: layer.rotation },
      font: { size: 20 },
      warp: layer.warp,
    });
  });
});
