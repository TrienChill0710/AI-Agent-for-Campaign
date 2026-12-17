import { describe, expect, it } from 'vitest';
import { getTextEditStyle } from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  TEXT_FRAME_PADDING_LEFT,
  TEXT_FRAME_PADDING_RIGHT,
} from '@makeit-pod/core/artwork/layers/text/textFrame';

const board = { width: 1000, height: 1000 };

function textLayer(letterSpacing: number) {
  const layer = createDefaultArtworkTextLayer({ x: 10, y: 20, zCoordinate: 0 });
  return {
    ...layer,
    width: 300,
    font: { ...layer.font, size: 50 },
    layout: { ...layer.layout, letterSpacing },
  } as ArtworkTextLayer;
}

describe('getTextEditStyle — letter spacing', () => {
  it('keeps the layer width when there is no letter spacing', () => {
    expect(getTextEditStyle(textLayer(0), { x: 0, y: 0 }, null, board).width).toBe(300);
  });

  it('widens the box by one spacing, the trailing spacing CSS adds after the last letter', () => {
    // 10% of a 50px font = 5px.
    const style = getTextEditStyle(textLayer(10), { x: 0, y: 0 }, null, board);
    expect(style.width).toBe(305);
    expect(style.transformOrigin).toBe(
      `${(TEXT_FRAME_PADDING_LEFT + 300 + TEXT_FRAME_PADDING_RIGHT) / 2}px 50%`,
    );
  });

  it('narrows the box for negative spacing', () => {
    expect(getTextEditStyle(textLayer(-10), { x: 0, y: 0 }, null, board).width).toBe(295);
  });
});
