import { describe, expect, it } from 'vitest';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkUnknownKindLayer } from '@makeit-pod/core/artwork/model/layout';
import type { LayerResponseDto } from '@makeit-pod/core/artwork/serialization/dto';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';

describe('layerUIOf', () => {
  it('finds the star map UI for a star map layer', () => {
    const layer = createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 1, diameter: 100 });

    expect(layerUIOf(layer)).toBe(layerUI.starmap);
  });

  it('finds the crossword UI for a crossword layer, not the image UI it is stored as', () => {
    const layer = createDefaultArtworkCrosswordLayer({ x: 0, y: 0, zCoordinate: 1 });

    expect(layerUIOf(layer)).toBe(layerUI.crossword);
  });

  it('finds the image UI for a plain image layer', () => {
    const layer = createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 });

    expect(layerUIOf(layer)).toBe(layerUI.image);
  });

  it('has no UI for a layer of a kind the editor lacks', () => {
    const unknown: ArtworkUnknownKindLayer = {
      type: 'UNKNOWN_KIND',
      id: 'unknown-7',
      zCoordinate: 1,
      raw: {
        id: 7,
        type: 'IMAGE',
        config: { layerKind: 'acme.badge' },
      } as unknown as LayerResponseDto,
    };

    expect(layerUIOf(unknown)).toBeUndefined();
  });

  it('has no UI for a layout', () => {
    expect(layerUIOf({ type: 'FRAME' })).toBeUndefined();
  });
});
