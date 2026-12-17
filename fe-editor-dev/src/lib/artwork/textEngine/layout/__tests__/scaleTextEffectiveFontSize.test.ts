import { describe, expect, it, vi } from 'vitest';
import type { LayoutFont, LoadedFont } from '@makeit-pod/core/artwork/engines/text/types';
import { getScaleTextEffectiveFontSize } from '@/lib/artwork/textEngine/layout/scaleTextEffectiveFontSize';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

const { font, loadedFont } = vi.hoisted(() => {
  const font = {
    unitsPerEm: 100,
    charToGlyph: (char: string) => ({
      index: char.charCodeAt(0),
      advanceWidth: 100,
      getPath: () => [],
    }),
    getKerningValue: () => 0,
  } as LayoutFont;
  const loadedFont = {
    family: 'Inter',
    weight: 400,
    unitsPerEm: 100,
    ascender: 80,
    descender: -20,
  } as LoadedFont;
  return { font, loadedFont };
});

vi.mock('@/lib/artwork/textEngine/fonts/fontEngine', async () => {
  const { layoutTextBox } = await import('@makeit-pod/core/artwork/engines/text/layout');
  return {
    fontEngine: {
      loadFont: async () => loadedFont,
      layoutText: async (input: Parameters<typeof layoutTextBox>[0]) =>
        layoutTextBox({ ...input, font, loadedFont }),
    },
  };
});

type LayerOverrides = {
  text: string;
  width: number;
  height: number;
  fontSize?: number;
  layout?: Partial<ArtworkTextLayer['layout']>;
};

function makeLayer({
  text,
  width,
  height,
  fontSize = 40,
  layout,
}: LayerOverrides): ArtworkTextLayer {
  const base = createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 });
  return {
    ...base,
    width,
    height,
    content: { ...base.content, text },
    font: { ...base.font, size: fontSize },
    layout: {
      ...base.layout,
      mode: 'scale-text',
      lineHeight: null,
      letterSpacing: 0,
      minSize: undefined,
      maxSize: undefined,
      ...layout,
    },
  };
}

describe('getScaleTextEffectiveFontSize', () => {
  it('returns the fitted font size', async () => {
    await expect(
      getScaleTextEffectiveFontSize(makeLayer({ text: 'ab', width: 200, height: 100 })),
    ).resolves.toBe(100);
  });
});
