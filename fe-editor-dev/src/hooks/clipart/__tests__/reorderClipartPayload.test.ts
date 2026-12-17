import { describe, expect, it } from 'vitest';
import { reorderClipartPayload } from '@/hooks/clipart/useReorderClipart';
import type { ClipartRecord } from '@/types/library.types';

const clipart = (id: number, numericalOrder: number): ClipartRecord => ({
  id,
  name: `C${id}`,
  assetType: 'clipart',
  collectionId: 1,
  media: { id, fileUrl: '', fileName: '', mimeType: 'image/png', fileSize: 0 },
  thumbnailMedia: null,
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [clipart(1, 10), clipart(2, 20), clipart(3, 30)];

describe('reorderClipartPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderClipartPayload(list, 0, 1)).toEqual({
      clipartId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderClipartPayload(list, 2, 0)).toEqual({
      clipartId: 3,
      nextId: 1,
      nextOrder: 10,
    });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderClipartPayload(list, 0, 2)).toEqual({
      clipartId: 1,
      prevId: 3,
      prevOrder: 30,
    });
  });
});
