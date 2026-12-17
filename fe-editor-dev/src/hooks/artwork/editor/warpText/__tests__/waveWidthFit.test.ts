import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { artworkTextWarps } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createWaveWidthFit } from '@/hooks/artwork/editor/warpText/waveWidthFit';

// Every character measures 10px wide, so the fitted width follows the text length.
vi.mock('@/lib/artwork/textEngine/fonts/fontEngine', () => ({
  fontEngine: {
    layoutText: async ({ text }: { text: string }) => ({
      lines: [{ width: text.length * 10, advanceWidth: text.length * 10 }],
    }),
  },
}));

type TextLayer = ReturnType<typeof createDefaultArtworkTextLayer>;

const store = () => useArtworkEditorStore.getState();
const textLayer = () => (store().layoutItems[0].layers ?? [])[0] as TextLayer;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function seed(heightScale: number) {
  const base = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 't1',
    x: 50,
    y: 60,
    zCoordinate: 1,
    warp: { type: 'wave', payload: { ...createDefaultWaveWarpPayload(), heightScale } },
  });
  const item: ArtworkLayoutItem = {
    id: 'lay1',
    name: 'lay1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 2000,
    height: 2000,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [{ ...base, content: { ...base.content, text: 'abcd' }, width: 203, height: 77 }],
  };
  store().hydrate({ layoutItems: [item], activeLayoutId: 'lay1', selectedLayoutIds: ['lay1'] });
}

const shape = (layer: TextLayer) => ({
  x: layer.xCoordinate,
  y: layer.yCoordinate,
  width: layer.width,
  height: layer.height,
  warp: layer.warp,
});

describe('createWaveWidthFit', () => {
  beforeEach(() => seed(15));

  it('grows the box with the text', async () => {
    const fit = createWaveWidthFit('lay1', textLayer());
    fit.update('abcdefgh');
    await settle();
    expect(textLayer().width).toBe(406);
  });

  it('returns to the starting shape when the text is typed back', async () => {
    const start = shape(textLayer());
    const fit = createWaveWidthFit('lay1', textLayer());
    for (const text of ['abcde', 'abcdefgh', 'abcdefghijk', 'abcdefgh', 'abcdef', 'abcd']) {
      fit.update(text);
      await settle();
    }
    expect(shape(textLayer())).toEqual(start);
  });

  // A canvas resize leaves a fractional width; fitted widths are whole pixels.
  it('returns to a fractional starting width when the text is typed back', async () => {
    const layer = textLayer();
    store().resizeTextLayer('lay1', 't1', {
      bounds: { width: 203.37, height: 77.41, rotation: layer.rotation },
    });
    const start = shape(textLayer());
    const fit = createWaveWidthFit('lay1', textLayer());
    fit.update('abcde');
    await settle();
    fit.update('abcd');
    await settle();
    expect(shape(textLayer())).toEqual(start);
  });

  it('drops a measurement that arrives after the fit is cancelled', async () => {
    const start = shape(textLayer());
    const fit = createWaveWidthFit('lay1', textLayer());
    fit.update('abcdefgh');
    fit.cancel();
    await settle();
    expect(shape(textLayer())).toEqual(start);
  });
});
