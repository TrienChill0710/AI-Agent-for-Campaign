import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  getTextEditChangeHandler,
  getTextEditStyle,
} from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

const updateTextContent = vi.hoisted(() => vi.fn());

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);
vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule(),
);
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => ({ updateTextContent }) },
}));

const board = { width: 1000, height: 1000 };

function warped(type: string): ArtworkTextLayer {
  const warp = artworkTextWarps
    .get(type)
    ?.insertion.buildWarp({ x: 0, y: 0, width: 300, height: 120 }) as ArtworkTextWarp;
  return createDefaultArtworkTextLayer({
    x: 10,
    y: 20,
    zCoordinate: 0,
    warp,
    warps: artworkTextWarps,
  });
}

const change = (value: string) =>
  ({ target: { value } }) as unknown as React.ChangeEvent<HTMLTextAreaElement>;

beforeEach(() => updateTextContent.mockClear());

describe('editing a warp plugin', () => {
  it('types an envelope warp in a visible box, like distort', () => {
    const style = getTextEditStyle(warped('acme.bulge'), { x: 0, y: 0 }, null, board);

    expect(style.color).not.toBe('transparent');
    expect(style.overflowY).toBe('hidden');
    expect(getTextEditChangeHandler('board-1', warped('acme.bulge'))).toBeUndefined();
  });

  it('types a payload warp live into the layer, like circle', () => {
    const layer = warped('acme.ring');
    const style = getTextEditStyle(layer, { x: 0, y: 0 }, null, board);

    expect(style.opacity).toBe(0);
    getTextEditChangeHandler('board-1', layer)?.(change('Hi'));
    expect(updateTextContent).toHaveBeenCalledWith('board-1', layer.id, { text: 'Hi' });
  });

  it('keeps the built-in edit models', () => {
    expect(getTextEditStyle(warped('wave'), { x: 0, y: 0 }, null, board).opacity).toBe(0);
    expect(getTextEditStyle(warped('circle'), { x: 0, y: 0 }, null, board).opacity).toBe(0);
    expect(getTextEditChangeHandler('board-1', warped('distort'))).toBeUndefined();
  });
});
