import { describe, expect, it, vi } from 'vitest';
import { artworkTextureScale } from '@/lib/artwork/artworkTexture';

vi.mock('@/lib/artwork/starMap/render', () => ({ editorStarMapServices: {} }));

describe('artworkTextureScale', () => {
  it('fits the board into the limit, keeping its aspect', () => {
    expect(artworkTextureScale({ width: 4500, height: 5400 }, { width: 900, height: 900 })).toBe(
      900 / 5400,
    );
    expect(artworkTextureScale({ width: 1000, height: 500 }, { width: 2048, height: 2048 })).toBe(
      2.048,
    );
  });

  it('is 0 for an empty board', () => {
    expect(artworkTextureScale({ width: 0, height: 100 }, { width: 100, height: 100 })).toBe(0);
  });
});
