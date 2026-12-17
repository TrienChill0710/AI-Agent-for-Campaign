import { describe, expect, it } from 'vitest';
import { normalizeArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/normalize';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

function apiLayer(layout: Record<string, unknown>) {
  return {
    id: 1,
    name: 'text',
    type: 'TEXT' as const,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 100,
    height: 20,
    rotation: 0,
    opacity: 100,
    zCoordinate: 1,
    assetId: undefined,
    config: { layout },
  };
}

describe('text layer font-size bounds', () => {
  it('creates new layers without min/max size', () => {
    const layer = createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 });
    expect(layer.layout.minSize).toBeUndefined();
    expect(layer.layout.maxSize).toBeUndefined();
  });

  it('leaves min/max empty when the saved layout has none', () => {
    const layer = normalizeArtworkTextLayer(artworkTextWarps, apiLayer({}));
    expect(layer.layout.minSize).toBeUndefined();
    expect(layer.layout.maxSize).toBeUndefined();
  });

  it('keeps legacy saved bounds as-is', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ minSize: 8, maxSize: 12 }),
    );
    expect(layer.layout).toMatchObject({ minSize: 8, maxSize: 12 });
  });

  it('does not clamp saved bounds below 8px', () => {
    const layer = normalizeArtworkTextLayer(artworkTextWarps, apiLayer({ minSize: 4, maxSize: 6 }));
    expect(layer.layout).toMatchObject({ minSize: 4, maxSize: 6 });
  });

  it('drops non-positive or non-numeric bounds', () => {
    const layer = normalizeArtworkTextLayer(
      artworkTextWarps,
      apiLayer({ minSize: 0, maxSize: 'big' as unknown as number }),
    );
    expect(layer.layout.minSize).toBeUndefined();
    expect(layer.layout.maxSize).toBeUndefined();
  });
});
