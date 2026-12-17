import { describe, expect, it } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';

// T2: image layer id generation must use the timestamp+random format (no
// bare `image-N` that resets per page load and collides with persisted
// layers). The dormant generateImageLayerId generator was removed.

describe('createDefaultArtworkImageLayer id (T2)', () => {
  it('produces an id with the image-<timestamp>-<random> format', () => {
    const layer = createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0 });
    expect(layer.id).toMatch(/^image-\d+-[a-z0-9]+$/);
  });

  it('produces unique ids across many calls', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      ids.add(createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: i }).id);
    }
    expect(ids.size).toBe(100);
  });
});
