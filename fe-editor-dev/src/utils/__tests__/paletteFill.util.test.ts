import { describe, expect, it } from 'vitest';
import { isTranslucentFill, paletteFillStyle } from '@/utils/paletteFill.util';
import { checkerboard } from '@/utils/swatch.util';

describe('isTranslucentFill', () => {
  it('is true only for a hex with alpha below ff', () => {
    expect(['#00FF0080', '#FFFFFF00', '#0000FF1a'].map(isTranslucentFill)).toEqual([
      true,
      true,
      true,
    ]);
    expect(['#FF0000', '#FF0000ff', 'https://cdn/x.png'].map(isTranslucentFill)).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe('paletteFillStyle', () => {
  it('puts a translucent colour on a checkerboard when asked', () => {
    expect(paletteFillStyle('#00FF0080', 12)).toEqual({
      background: `linear-gradient(#00FF0080, #00FF0080), ${checkerboard(12)}`,
    });
  });

  it('paints an opaque colour, or any colour without a checker, flat', () => {
    expect(paletteFillStyle('#FF0000', 12)).toEqual({ backgroundColor: '#FF0000' });
    expect(paletteFillStyle('#00FF0080')).toEqual({ backgroundColor: '#00FF0080' });
  });
});
