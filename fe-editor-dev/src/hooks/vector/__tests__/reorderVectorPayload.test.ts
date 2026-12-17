import { describe, expect, it } from 'vitest';
import { reorderVectorPayload } from '@/hooks/vector/useReorderVector';
import type { VectorRecord } from '@/types/element.types';

const vector = (id: number, numericalOrder: number): VectorRecord => ({
  id,
  name: `V${id}`,
  collectionId: 1,
  contentHash: '',
  format: 'svg',
  colorType: 'single_color',
  metadata: null,
  media: { id, fileUrl: '', fileName: '', mimeType: 'image/svg+xml', fileSize: 0 },
  thumbnailMedia: null,
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [vector(1, 10), vector(2, 20), vector(3, 30)];

describe('reorderVectorPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderVectorPayload(list, 0, 1)).toEqual({
      vectorId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderVectorPayload(list, 2, 0)).toEqual({ vectorId: 3, nextId: 1, nextOrder: 10 });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderVectorPayload(list, 0, 2)).toEqual({ vectorId: 1, prevId: 3, prevOrder: 30 });
  });
});
