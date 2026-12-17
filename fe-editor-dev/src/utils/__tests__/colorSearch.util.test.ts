import { describe, expect, it } from 'vitest';
import type { CollectionRecord, LibraryRecord } from '@/types/library.types';
import {
  paletteColorsFromCollections,
  paletteColorsFromLibraries,
  toPaletteMatch,
} from '@/utils/colorSearch.util';

describe('toPaletteMatch', () => {
  it('shows a palette hit through the colours it is given, under its library', () => {
    const match = toPaletteMatch({ id: 10, name: 'Sunset', itemsCount: 4, libraryId: 3 }, [
      '#FF0000',
      '#00FF00',
    ]);

    expect(match).toEqual({
      collection: { id: 10, name: 'Sunset', colors: ['#FF0000', '#00FF00'], itemsCount: 4 },
      folderId: 3,
    });
  });

  it('has no colours to show when the page has none for that palette', () => {
    expect(
      toPaletteMatch({ id: 10, name: 'Sunset', itemsCount: 0, libraryId: 3 }).collection.colors,
    ).toEqual([]);
  });
});

describe('palette colour lookups', () => {
  it('pairs a library palettes with its colour codes by position', () => {
    const library = {
      id: 3,
      collections: [{ id: 10 }, { id: 11 }],
      colorCodes: [['#FF0000'], ['#000000', '#FFFFFF']],
    } as unknown as LibraryRecord;

    const colors = paletteColorsFromLibraries([library]);

    expect(colors.get(10)).toEqual(['#FF0000']);
    expect(colors.get(11)).toEqual(['#000000', '#FFFFFF']);
  });

  it('reads a loaded palette colour codes by id', () => {
    const palette = { id: 10, colorCodes: ['#123456'] } as unknown as CollectionRecord;

    expect(paletteColorsFromCollections([palette]).get(10)).toEqual(['#123456']);
  });
});
