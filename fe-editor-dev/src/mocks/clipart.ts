import type {
  ClipartResponseDto,
  CollectionResponseDto,
  LibraryResponseDto,
  MediaResponseDto,
} from '@/lib/api/types.gen';

const TILES = ['/mock/folder-tile-1.png', '/mock/folder-tile-2.png', '/mock/folder-tile-3.png'];
const CLIPART = '/mock/vector-clipart.png';
const CAT = '/images/clipart/cat.svg';

const STAMP = '2026-09-01T00:00:00.000Z';

const LIBRARY_NAMES = [
  'Halloween Pack',
  'Christmas Pack',
  'Summer Vibes',
  'Animal Friends',
  'Floral Set',
  'Retro Badges',
  'Sport Icons',
  'Baby Shower',
];

const COLLECTION_NAMES = ['Outline', 'Filled', 'Sticker'];

const mediaFor = (id: number, fileUrl: string): MediaResponseDto => ({
  id,
  fileUrl,
  fileName: fileUrl.split('/').pop() ?? '',
  mimeType: fileUrl.endsWith('.svg') ? 'image/svg+xml' : 'image/png',
  fileSize: 0,
});

const clipartsFor = (collectionId: number, count: number): ClipartResponseDto[] =>
  Array.from({ length: count }, (_, index) => {
    const id = collectionId * 100 - index;
    return {
      id,
      name: `Clipart ${index + 1}`,
      assetType: 'clipart',
      media: mediaFor(id, [...TILES, CAT, CLIPART][index % 5]),
      thumbnailMedia: null,
      thumbnailSourceMediaId: null,
      thumbnailSourceMedia: null,
      thumbnailCrop: null,
      numericalOrder: index,
      collectionId,
      createdAt: STAMP,
      updatedAt: STAMP,
    };
  });

const collectionsFor = (libraryId: number): CollectionResponseDto[] =>
  COLLECTION_NAMES.map((name, index) => {
    const id = libraryId * 10 - index;
    const cliparts = clipartsFor(id, 8 - index);
    return {
      id,
      name: `${name} ${index + 1}`,
      numericalOrder: index,
      libraryId,
      assetType: 'clipart',
      itemsCount: cliparts.length,
      previewItems: cliparts.slice(0, 5).map((clipart) => clipart.media),
      cliparts,
      tags: [],
      thumbnailMedia: null,
      thumbnailSourceMediaId: null,
      thumbnailSourceMedia: null,
      thumbnailCrop: null,
      createdAt: STAMP,
      updatedAt: STAMP,
    };
  });

export const MOCK_LIBRARIES: LibraryResponseDto[] = LIBRARY_NAMES.map((name, index) => {
  const id = -(index + 1);
  const collections = collectionsFor(id);
  return {
    id,
    shopId: 1,
    name,
    assetType: 'clipart',
    createdAt: STAMP,
    updatedAt: STAMP,
    collectionsCount: collections.length,
    itemsCount: collections.reduce((total, entry) => total + entry.itemsCount, 0),
    previewItems: collections.flatMap((entry) => entry.previewItems).slice(0, 5),
    collections,
  };
});

export const MOCK_LIBRARY_LIST = (libraries: LibraryResponseDto[], isLoading: boolean) =>
  isLoading || libraries.length > 0 ? libraries : MOCK_LIBRARIES;

export const MOCK_LIBRARY = (id: string | number) =>
  MOCK_LIBRARIES.find((library) => library.id === Number(id));

export const MOCK_COLLECTION = (libraryId: string | number, collectionId: string | number) =>
  MOCK_LIBRARY(libraryId)?.collections?.find(
    (collection) => collection.id === Number(collectionId),
  );
