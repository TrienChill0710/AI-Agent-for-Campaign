import { describe, expect, it } from 'vitest';
import { reorderPayload } from '@/hooks/collection/useReorderCollection';
import type { CollectionRecord } from '@/types/library.types';

const collection = (id: number, numericalOrder: number): CollectionRecord => ({
  id,
  name: `C${id}`,
  libraryId: 1,
  itemsCount: 0,
  previewItems: [],
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [collection(1, 10), collection(2, 20), collection(3, 30)];

describe('reorderPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderPayload(list, 0, 1)).toEqual({
      collectionId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderPayload(list, 2, 0)).toEqual({ collectionId: 3, nextId: 1, nextOrder: 10 });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderPayload(list, 0, 2)).toEqual({ collectionId: 1, prevId: 3, prevOrder: 30 });
  });
});
