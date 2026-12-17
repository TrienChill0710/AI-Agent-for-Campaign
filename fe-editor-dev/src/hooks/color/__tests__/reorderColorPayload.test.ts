import { describe, expect, it } from 'vitest';
import { reorderColorPayload } from '@/hooks/color/useReorderColor';
import type { ColorRecord } from '@/types/element.types';

const color = (id: number, numericalOrder: number): ColorRecord => ({
  id,
  name: `V${id}`,
  collectionId: 1,
  fillType: 'solid',
  solidHex: '#000000',
  solidOpacity: 100,
  gradientType: null,
  gradientAngle: null,
  gradientStops: null,
  thumbnailMedia: null,
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [color(1, 10), color(2, 20), color(3, 30)];

describe('reorderColorPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderColorPayload(list, 0, 1)).toEqual({
      colorId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderColorPayload(list, 2, 0)).toEqual({ colorId: 3, nextId: 1, nextOrder: 10 });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderColorPayload(list, 0, 2)).toEqual({ colorId: 1, prevId: 3, prevOrder: 30 });
  });
});
