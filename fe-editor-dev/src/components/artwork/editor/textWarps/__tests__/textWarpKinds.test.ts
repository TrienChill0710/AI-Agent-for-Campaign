import { describe, expect, it } from 'vitest';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

describe('textWarpKinds', () => {
  it('has a UI for every warp type the app composes', () => {
    for (const type of artworkTextWarps.types) {
      expect(textWarpUI[type]?.type).toBe(type);
    }
  });

  it('does not ship the Bulge test fixture', () => {
    expect(artworkTextWarps.has('acme.bulge')).toBe(false);
  });
});
