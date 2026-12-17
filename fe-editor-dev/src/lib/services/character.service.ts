import { API_PATHS } from '@/constants/api.constant';
import { client } from '@/lib/api/client.gen';
import type {
  CharacterFolderRecord,
  CharacterListEntry,
  CharacterListParams,
  CharacterPage,
  CharacterPageResponse,
  CharacterRecord,
  CharacterResponse,
  CharacterTagsBody,
  CreateCharactersBody,
  UpdateCharacterBody,
} from '@/types/character.types';
import type { TagRecord } from '@/types/library.types';
import type { UploadedMedia } from '@/types/upload.types';
import { uploadFiles } from '@/lib/services/upload.service';

const listQuery = ({
  type,
  search,
  page = 1,
  limit = 20,
  orderBy,
  orderDirection,
}: CharacterListParams) => ({
  page,
  limit,
  ...(type ? { type } : {}),
  ...(search ? { search } : {}),
  ...(orderBy ? { orderBy } : {}),
  ...(orderDirection ? { orderDirection } : {}),
});

const unwrap = <T>(result: { data?: unknown; error?: unknown }): T => {
  if (result.error) {
    throw result.error;
  }
  return (result.data as CharacterResponse<T>).data;
};

const unwrapPage = <T>(result: { data?: unknown; error?: unknown }): CharacterPage<T> => {
  if (result.error) {
    throw result.error;
  }
  const payload = (result.data as CharacterPageResponse<T>).data;
  return { items: payload.data, pagination: payload.pagination };
};

/** Folders and characters that sit at the root, mixed in one list. */
export const fetchCharacterRoot = async (
  params: CharacterListParams = {},
): Promise<CharacterPage<CharacterListEntry>> =>
  unwrapPage(await client.get({ url: API_PATHS.characters, query: listQuery(params) }));

export const fetchFolderCharacters = async (
  folderId: number | string,
  params: CharacterListParams = {},
): Promise<CharacterPage<CharacterRecord>> =>
  unwrapPage(
    await client.get({
      url: API_PATHS.characterFolderCharacters,
      path: { id: Number(folderId) },
      query: listQuery(params),
    }),
  );

export const fetchCharacterFolder = async (id: number | string): Promise<CharacterFolderRecord> =>
  unwrap(await client.get({ url: API_PATHS.characterFolderDetail, path: { id: Number(id) } }));

export const fetchCharacter = async (id: number | string): Promise<CharacterRecord> =>
  unwrap(await client.get({ url: API_PATHS.characterDetail, path: { id: Number(id) } }));

export const createCharacterFolder = async (name: string): Promise<CharacterFolderRecord> =>
  unwrap(await client.post({ url: API_PATHS.characterFolderCreate, body: { name } }));

/** At most 100 characters per request; each needs the media id of an uploaded file. */
export const createCharacters = async (body: CreateCharactersBody): Promise<CharacterRecord[]> =>
  unwrap(await client.post({ url: API_PATHS.characterCreate, body }));

export const renameCharacterFolder = async (
  id: number | string,
  name: string,
): Promise<CharacterFolderRecord> =>
  unwrap(
    await client.put({
      url: API_PATHS.characterFolderUpdate,
      path: { id: Number(id) },
      body: { name },
    }),
  );

export const updateCharacter = async (
  id: number | string,
  body: UpdateCharacterBody,
): Promise<CharacterRecord> =>
  unwrap(await client.put({ url: API_PATHS.characterUpdate, path: { id: Number(id) }, body }));

/** Stores the set sent: the kept ids plus an optional new tag name. */
export const setCharacterFolderTags = async (
  id: number | string,
  body: CharacterTagsBody,
): Promise<TagRecord[]> =>
  unwrap(
    await client.post({ url: API_PATHS.characterFolderAddTags, path: { id: Number(id) }, body }),
  );

export const setCharacterTags = async (
  id: number | string,
  body: CharacterTagsBody,
): Promise<TagRecord[]> =>
  unwrap(await client.post({ url: API_PATHS.characterAddTags, path: { id: Number(id) }, body }));

export const duplicateCharacters = async (
  ids: Array<number | string>,
): Promise<CharacterRecord[]> =>
  unwrap(await client.post({ url: API_PATHS.charactersDuplicate, body: { ids: ids.map(Number) } }));

export const duplicateCharacterFolder = async (
  id: number | string,
): Promise<CharacterFolderRecord> =>
  unwrap(await client.post({ url: API_PATHS.characterFolderDuplicate, path: { id: Number(id) } }));

export const moveCharactersToFolder = async (
  characterIds: Array<number | string>,
  folderId: number | string,
): Promise<CharacterFolderRecord> =>
  unwrap(
    await client.post({
      url: API_PATHS.charactersMoveToFolder,
      body: { characterIds: characterIds.map(Number), folderId: Number(folderId) },
    }),
  );

export const removeCharactersFromFolder = async (
  characterIds: Array<number | string>,
): Promise<void> =>
  unwrap(
    await client.post({
      url: API_PATHS.charactersRemoveFromFolder,
      body: { characterIds: characterIds.map(Number) },
    }),
  );

export const deleteCharacters = async (ids: Array<number | string>): Promise<void> =>
  unwrap(await client.delete({ url: API_PATHS.charactersDelete, body: { ids: ids.map(Number) } }));

/** Removes the folders together with every character inside them. */
export const deleteCharacterFolders = async (ids: Array<number | string>): Promise<void> =>
  unwrap(
    await client.delete({ url: API_PATHS.characterFoldersDelete, body: { ids: ids.map(Number) } }),
  );

export const uploadCharacterFiles = (files: File[]): Promise<UploadedMedia<'character'>[]> =>
  uploadFiles('character', files);
