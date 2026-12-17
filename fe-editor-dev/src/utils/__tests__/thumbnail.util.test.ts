import { describe, expect, it } from 'vitest';
import { isEdited, thumbnailToFile } from '@/utils/thumbnail.util';

const draft = {
  mode: 'image' as const,
  imageUrl: 'blob:picked',
  offset: { x: 0, y: 0 },
  zoom: 1,
};

describe('isEdited', () => {
  it('reports an untouched picture', () => {
    expect(isEdited(draft)).toBe(false);
  });

  it('reports a dragged or zoomed picture', () => {
    expect(isEdited({ ...draft, offset: { x: 12, y: 0 } })).toBe(true);
    expect(isEdited({ ...draft, zoom: 1.5 })).toBe(true);
  });
});

describe('thumbnailToFile', () => {
  it('uploads an untouched picture as it is', async () => {
    const picked = new File(['png'], 'picked.png', { type: 'image/png' });

    await expect(thumbnailToFile(draft, 'Arrow', 242, picked)).resolves.toBe(picked);
  });

  it('refuses an image thumbnail with nothing picked', async () => {
    await expect(thumbnailToFile({ ...draft, imageUrl: undefined }, 'Arrow', 242)).rejects.toThrow(
      'Pick a picture first',
    );
  });
});
