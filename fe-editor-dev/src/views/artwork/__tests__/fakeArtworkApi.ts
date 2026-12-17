import type { Mock } from 'vitest';
import type { ArtworkItem } from '@/types/artwork.types';

/**
 * Characterization fixtures for ArtworkView: factories for projects/folders,
 * and the response shapes the fake ArtWork SDK returns.
 *
 * The mock `vi.fn()`s themselves must be created via `vi.hoisted()` inside
 * each test file's own `vi.mock('@/lib/api/sdk.gen', ...)` call — Vitest only
 * hoists a `vi.hoisted` call that lives in the same file as the `vi.mock`
 * that references it, so they can't be defined here and exported.
 */
export interface ArtworkApiMocks {
  findAll: Mock;
  findAllInFolder: Mock;
  update: Mock;
  updateFolder: Mock;
  createFolder: Mock;
  moveToFolder: Mock;
  removeFromFolder: Mock;
  duplicate: Mock;
  duplicateMany: Mock;
  removeFolders: Mock;
  removeMany: Mock;
}

export function resetArtworkApi(artworkApi: ArtworkApiMocks) {
  for (const fn of Object.values(artworkApi)) fn.mockReset();
}

export function aProject(
  id: number,
  name: string,
  overrides: Partial<ArtworkItem> = {},
): ArtworkItem {
  return {
    id,
    shopId: 1,
    type: 'ARTWORK',
    name,
    thumbnail: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

export function aFolder(
  id: number,
  name: string,
  artworkCount = 0,
  overrides: Partial<ArtworkItem> = {},
): ArtworkItem {
  return {
    id,
    shopId: 1,
    type: 'FOLDER',
    name,
    thumbnail: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    artworkCount,
    ...overrides,
  };
}

/** A page shaped like the real `artworkControllerFindAll`/`FindAllInFolder` response. */
export function listPage(
  items: ArtworkItem[],
  pagination: { currentPage?: number; totalPages?: number } = {},
) {
  return {
    data: {
      data: items,
      pagination: {
        limit: 20,
        currentPage: pagination.currentPage ?? 1,
        totalRecords: items.length,
        totalPages: pagination.totalPages ?? 1,
      },
    },
  };
}

/** statusCode: 404 is what `isNotFoundError` checks for. */
export const notFoundError = () => ({ statusCode: 404 });
