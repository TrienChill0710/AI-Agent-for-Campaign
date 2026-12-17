import type { CollectionRecord, LibraryRecord } from '@/types/library.types';

interface PaletteMatchSource {
  id: number;
  name: string;
  itemsCount: number;
  libraryId: number;
}

/**
 * A palette search hit for PaletteSearch. Search sends no colour codes and its
 * previewItems are swatch thumbnails, which a user can swap for any picture,
 * so the stripes come from the codes the page has already loaded.
 */
export const toPaletteMatch = (collection: PaletteMatchSource, colors: string[] = []) => ({
  collection: {
    id: collection.id,
    name: collection.name,
    colors,
    itemsCount: collection.itemsCount,
  },
  folderId: collection.libraryId,
});

/** Palette id → its colour codes; a library lists its palettes and their codes in the same order. */
export const paletteColorsFromLibraries = (libraries: LibraryRecord[]) =>
  new Map(
    libraries.flatMap((library) =>
      (library.collections ?? []).map(
        (collection, index) => [collection.id, library.colorCodes?.[index] ?? []] as const,
      ),
    ),
  );

export const paletteColorsFromCollections = (collections: CollectionRecord[]) =>
  new Map(collections.map((collection) => [collection.id, collection.colorCodes ?? []] as const));
