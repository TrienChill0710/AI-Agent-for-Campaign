import { describe, expect, it } from 'vitest';
import { addMoonphaseCustomStyle } from '../data/commands';
import { createDefaultMoonphaseLayer } from '../data/defaults';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { bakeMoonphaseLayer } from '../data/bake';

const MEDIA = 'https://cdn.test/media/1/image';

const withCustom = (width: number, height: number) => {
  const base = createDefaultMoonphaseLayer({ id: 'moonphase-1', x: 0, y: 0, zCoordinate: 1 });
  const layer = addMoonphaseCustomStyle(
    { ...base, width: 200, height: 200 },
    {
      id: 'custom-a',
      name: 'Ours',
      images: Array.from({ length: 8 }, (_, i) => ({ src: `${MEDIA}/${i}.png`, width, height })),
    },
  );
  return { ...layer, moonphase: { ...layer.moonphase, style: 'custom-a' } };
};

const imageNodeOf = (node: unknown): Record<string, unknown> | null => {
  if (!node || typeof node !== 'object') return null;
  const record = node as Record<string, unknown>;
  if (record.kind === 'image') return record;
  for (const child of (record.children as unknown[]) ?? []) {
    const found = imageNodeOf(child);
    if (found) return found;
  }
  return null;
};

describe('moonphase custom image fit', () => {
  it.each([
    [400, 200, { width: 200, height: 100, transform: [1, 0, 0, 1, 0, 50] }],
    [100, 300, { width: 200 / 3, height: 200, transform: [1, 0, 0, 1, (200 - 200 / 3) / 2, 0] }],
  ])('fits a %ix%i photo inside the square, centred', async (width, height, expected) => {
    const services = { imageSize: () => null } as unknown as BakeServices;
    const node = await bakeMoonphaseLayer(
      withCustom(width, height),
      createBakeContext(artworkLayerSet, services),
    );
    const image = imageNodeOf(node);
    expect(image?.width).toBeCloseTo(expected.width);
    expect(image?.height).toBeCloseTo(expected.height);
    for (const [index, value] of (image?.transform as number[]).entries()) {
      expect(value).toBeCloseTo(expected.transform[index]);
    }
  });
});
