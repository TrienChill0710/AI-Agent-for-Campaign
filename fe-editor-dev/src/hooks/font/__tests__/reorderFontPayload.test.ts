import { describe, expect, it } from 'vitest';
import { reorderFontPayload } from '@/hooks/font/useReorderFont';
import type { FontRecord } from '@/types/element.types';

const font = (id: number, numericalOrder: number): FontRecord => ({
  id,
  name: `V${id}`,
  collectionId: 1,
  normalizedName: null,
  familyName: null,
  weightName: null,
  weightValue: null,
  style: null,
  format: 'ttf',
  postscriptName: null,
  originalFilename: null,
  media: { id, fileUrl: '', fileName: '', mimeType: 'font/ttf', fileSize: 0 },
  thumbnailMedia: null,
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [font(1, 10), font(2, 20), font(3, 30)];

describe('reorderFontPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderFontPayload(list, 0, 1)).toEqual({
      fontId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderFontPayload(list, 2, 0)).toEqual({ fontId: 3, nextId: 1, nextOrder: 10 });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderFontPayload(list, 0, 2)).toEqual({ fontId: 1, prevId: 3, prevOrder: 30 });
  });
});
