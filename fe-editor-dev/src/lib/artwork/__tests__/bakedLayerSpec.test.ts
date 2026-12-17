import { describe, expect, it } from 'vitest';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { bakeImageLayer } from '@makeit-pod/core/artwork/layers/image/bake';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { bakeLayerSpec, sessionSourceAlias, sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';

const services = {
  fontEngine: { layoutText: () => ({}) },
  imageSize: () => null,
} as unknown as BakeServices;

function image(src: string, size?: { width: number; height: number }): ArtworkImageLayer {
  return {
    ...createDefaultArtworkImageLayer({ x: 40, y: 60, zCoordinate: 0, src }),
    rotation: 30,
    opacity: 50,
    ...(size ? { naturalWidth: size.width, naturalHeight: size.height } : {}),
  };
}

describe('sessionSourceAlias', () => {
  it('stands for a session-only URL under a media path, the same one each time', () => {
    const alias = sessionSourceAlias('blob:https://app.test/1');

    expect(alias).toMatch(/^media\/session\/s\d+$/);
    expect(sessionSourceAlias('blob:https://app.test/1')).toBe(alias);
    expect(sessionSourceUrl(alias)).toBe('blob:https://app.test/1');
  });

  it('leaves any other source as it is', () => {
    expect(sessionSourceUrl('media/2/image/a.png')).toBe('media/2/image/a.png');
  });
});

describe('bakeLayerSpec', () => {
  it('bakes the content in the box at the origin, unrotated and opaque, with its file URLs', () => {
    const src = 'https://s3.test/editor/media/2/image/a.png';
    const spec = bakeLayerSpec(image(src, { width: 400, height: 200 }), bakeImageLayer, services, {
      width: 100,
      height: 100,
    });

    expect(spec?.placed.pixelSize).toEqual({ width: 100, height: 100 });
    const [node] = spec?.placed.spec.nodes ?? [];
    // Contain-fit: 100 × 50, centred; no rotation, full opacity.
    expect(node).toMatchObject({ kind: 'image', width: 100, height: 50, opacity: 1 });
    expect(node?.transform).toEqual([1, 0, 0, 1, 0, 25]);
    expect(Object.values(spec?.sources ?? {})).toEqual([src]);
  });

  it('bakes a session-only source through its alias', () => {
    const alias = sessionSourceAlias('blob:https://app.test/preview');
    const spec = bakeLayerSpec(image(alias, { width: 10, height: 10 }), bakeImageLayer, services, {
      width: 50,
      height: 50,
    });

    expect(spec?.placed.spec.assets).toEqual({
      [`media:${alias}`]: { scope: 'media', path: alias },
    });
  });

  it('is null when the bake leaves the layer out', () => {
    const external = image('https://elsewhere.test/a.png', { width: 10, height: 10 });

    expect(bakeLayerSpec(external, bakeImageLayer, services, { width: 50, height: 50 })).toBeNull();
  });
});
