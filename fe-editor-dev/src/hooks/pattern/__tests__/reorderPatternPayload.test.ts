import { describe, expect, it } from 'vitest';
import { reorderPatternPayload } from '@/hooks/pattern/useReorderPattern';
import type { PatternRecord } from '@/types/element.types';

const pattern = (id: number, numericalOrder: number): PatternRecord => ({
  id,
  name: `V${id}`,
  collectionId: 1,
  contentHash: '',
  format: 'png',
  width: null,
  height: null,
  hasAlpha: null,
  media: { id, fileUrl: '', fileName: '', mimeType: 'image/png', fileSize: 0 },
  thumbnailMedia: null,
  numericalOrder,
  createdAt: '',
  updatedAt: '',
});

const list = [pattern(1, 10), pattern(2, 20), pattern(3, 30)];

describe('reorderPatternPayload', () => {
  it('reports both neighbours when dropped in the middle', () => {
    expect(reorderPatternPayload(list, 0, 1)).toEqual({
      patternId: 1,
      prevId: 2,
      prevOrder: 20,
      nextId: 3,
      nextOrder: 30,
    });
  });

  it('omits the previous neighbour when dropped first', () => {
    expect(reorderPatternPayload(list, 2, 0)).toEqual({ patternId: 3, nextId: 1, nextOrder: 10 });
  });

  it('omits the next neighbour when dropped last', () => {
    expect(reorderPatternPayload(list, 0, 2)).toEqual({ patternId: 1, prevId: 3, prevOrder: 30 });
  });
});
