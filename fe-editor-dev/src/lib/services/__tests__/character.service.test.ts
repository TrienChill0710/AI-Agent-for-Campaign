import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client.gen', () => ({
  client: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

vi.mock('@/lib/services/upload.service', () => ({ uploadFiles: vi.fn() }));

import { client } from '@/lib/api/client.gen';
import { uploadFiles } from '@/lib/services/upload.service';
import {
  createCharacterFolder,
  createCharacters,
  deleteCharacterFolders,
  deleteCharacters,
  duplicateCharacterFolder,
  duplicateCharacters,
  fetchCharacter,
  fetchCharacterFolder,
  fetchCharacterRoot,
  fetchFolderCharacters,
  moveCharactersToFolder,
  removeCharactersFromFolder,
  renameCharacterFolder,
  setCharacterFolderTags,
  setCharacterTags,
  updateCharacter,
  uploadCharacterFiles,
} from '@/lib/services/character.service';

const mocked = client as unknown as Record<
  'get' | 'post' | 'put' | 'delete',
  ReturnType<typeof vi.fn>
>;
const upload = uploadFiles as unknown as ReturnType<typeof vi.fn>;

const media = {
  id: 12,
  fileUrl: 'https://cdn/a.png',
  fileName: 'a.png',
  mimeType: 'image/png',
  fileSize: 1,
};
const character = {
  id: 16,
  shopId: 1,
  folderId: null,
  type: 'CHARACTER' as const,
  name: 'Warrior',
  format: 'png',
  media,
  thumbnailMedia: null,
  tags: [],
  createdAt: '',
  updatedAt: '',
};
const folder = {
  id: 5,
  shopId: 1,
  type: 'FOLDER' as const,
  name: 'Mystic Grove',
  characterCount: 0,
  previewItems: [],
  tags: [],
  createdAt: '',
  updatedAt: '',
};
const pagination = { limit: 20, currentPage: 1, totalRecords: 2, totalPages: 1 };
const ok = (data: unknown) => ({ data: { data, message: 'OK', timestamp: '' } });
const apiError = { statusCode: 404, message: 'Character not found' };

beforeEach(() => vi.clearAllMocks());

describe('reading characters', () => {
  it('lists the root with folders and characters mixed', async () => {
    mocked.get.mockResolvedValue(ok({ data: [folder, character], pagination, timestamp: '' }));

    await expect(
      fetchCharacterRoot({
        type: 'FOLDER',
        search: 'war',
        orderBy: 'name',
        orderDirection: 'DESC',
      }),
    ).resolves.toEqual({ items: [folder, character], pagination });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/characters/list',
      query: {
        page: 1,
        limit: 20,
        type: 'FOLDER',
        search: 'war',
        orderBy: 'name',
        orderDirection: 'DESC',
      },
    });
  });

  it('sends only paging when nothing else is asked for', async () => {
    mocked.get.mockResolvedValue(ok({ data: [], pagination, timestamp: '' }));

    await fetchCharacterRoot();
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/characters/list',
      query: { page: 1, limit: 20 },
    });
  });

  it('lists the characters inside a folder', async () => {
    mocked.get.mockResolvedValue(ok({ data: [character], pagination, timestamp: '' }));

    await expect(fetchFolderCharacters('5', { search: 'ma', page: 2 })).resolves.toEqual({
      items: [character],
      pagination,
    });
    expect(mocked.get).toHaveBeenCalledWith({
      url: '/api/characters/folder/{id}/characters',
      path: { id: 5 },
      query: { page: 2, limit: 20, search: 'ma' },
    });
  });

  it('reads one folder and one character', async () => {
    mocked.get.mockResolvedValueOnce(ok(folder)).mockResolvedValueOnce(ok(character));

    await expect(fetchCharacterFolder('5')).resolves.toEqual(folder);
    await expect(fetchCharacter('16')).resolves.toEqual(character);
    expect(mocked.get.mock.calls.map(([options]) => options)).toEqual([
      { url: '/api/characters/folder/{id}', path: { id: 5 } },
      { url: '/api/characters/{id}', path: { id: 16 } },
    ]);
  });

  it('throws the API error', async () => {
    mocked.get.mockResolvedValue({ error: apiError });

    await expect(fetchCharacter(999)).rejects.toEqual(apiError);
    await expect(fetchCharacterRoot()).rejects.toEqual(apiError);
  });
});

describe('creating characters', () => {
  it('creates a folder by name', async () => {
    mocked.post.mockResolvedValue(ok(folder));

    await expect(createCharacterFolder('Mystic Grove')).resolves.toEqual(folder);
    expect(mocked.post).toHaveBeenCalledWith({
      url: '/api/characters/folder/create',
      body: { name: 'Mystic Grove' },
    });
  });

  it('creates many characters in one request, optionally inside a folder', async () => {
    mocked.post.mockResolvedValue(ok([character]));
    const body = {
      folderId: 5,
      characters: [
        { name: 'Mage', mediaId: 14 },
        { name: 'Healer', mediaId: 15, thumbnailMediaId: 16 },
      ],
    };

    await expect(createCharacters(body)).resolves.toEqual([character]);
    expect(mocked.post).toHaveBeenCalledWith({ url: '/api/characters/create', body });
  });

  it('uploads character pictures as character media', async () => {
    const uploaded = [
      { mediaId: 12, key: 'media/1/character/12.png', fileUrl: 'u', fileName: 'a.png' },
    ];
    upload.mockResolvedValue(uploaded);
    const files = [new File(['png'], 'a.png', { type: 'image/png' })];

    await expect(uploadCharacterFiles(files)).resolves.toEqual(uploaded);
    expect(upload).toHaveBeenCalledWith('character', files);
  });

  it('throws when the upload is refused', async () => {
    upload.mockRejectedValue({ statusCode: 415, message: 'Not an image' });

    await expect(uploadCharacterFiles([])).rejects.toEqual({
      statusCode: 415,
      message: 'Not an image',
    });
  });
});

describe('changing characters', () => {
  it('renames a folder', async () => {
    mocked.put.mockResolvedValue(ok(folder));

    await renameCharacterFolder('7', 'Sunrise Tales');
    expect(mocked.put).toHaveBeenCalledWith({
      url: '/api/characters/folder/update/{id}',
      path: { id: 7 },
      body: { name: 'Sunrise Tales' },
    });
  });

  it('renames a character or clears its thumbnail', async () => {
    mocked.put.mockResolvedValue(ok(character));

    await updateCharacter(16, { name: 'Warrior Prime' });
    await updateCharacter(17, { thumbnailMediaId: null });
    expect(mocked.put.mock.calls.map(([options]) => options)).toEqual([
      { url: '/api/characters/update/{id}', path: { id: 16 }, body: { name: 'Warrior Prime' } },
      { url: '/api/characters/update/{id}', path: { id: 17 }, body: { thumbnailMediaId: null } },
    ]);
  });

  it('stores the tag set of a folder and of a character', async () => {
    mocked.post.mockResolvedValue(ok([{ id: 1, name: 'Fantasy' }]));

    await expect(setCharacterFolderTags(5, { tagIds: [1], tagName: 'Hero' })).resolves.toEqual([
      { id: 1, name: 'Fantasy' },
    ]);
    await setCharacterTags(16, { tagIds: [] });
    expect(mocked.post.mock.calls.map(([options]) => options)).toEqual([
      {
        url: '/api/characters/folder/add-tags/{id}',
        path: { id: 5 },
        body: { tagIds: [1], tagName: 'Hero' },
      },
      { url: '/api/characters/add-tags/{id}', path: { id: 16 }, body: { tagIds: [] } },
    ]);
  });

  it('duplicates characters in bulk and a folder with its characters', async () => {
    mocked.post.mockResolvedValueOnce(ok([character])).mockResolvedValueOnce(ok(folder));

    await expect(duplicateCharacters(['18', 19])).resolves.toEqual([character]);
    await expect(duplicateCharacterFolder('5')).resolves.toEqual(folder);
    expect(mocked.post.mock.calls.map(([options]) => options)).toEqual([
      { url: '/api/characters/duplicate', body: { ids: [18, 19] } },
      { url: '/api/characters/folder/duplicate/{id}', path: { id: 5 } },
    ]);
  });

  it('moves characters into a folder and back to the root', async () => {
    mocked.post.mockResolvedValueOnce(ok(folder)).mockResolvedValueOnce(ok(null));

    await moveCharactersToFolder([16, '17'], '6');
    await expect(removeCharactersFromFolder([16])).resolves.toBeNull();
    expect(mocked.post.mock.calls.map(([options]) => options)).toEqual([
      { url: '/api/characters/move-to-folder', body: { characterIds: [16, 17], folderId: 6 } },
      { url: '/api/characters/remove-from-folder', body: { characterIds: [16] } },
    ]);
  });

  it('deletes characters and folders by id list', async () => {
    mocked.delete.mockResolvedValue(ok(null));

    await deleteCharacters(['17']);
    await deleteCharacterFolders([6]);
    expect(mocked.delete.mock.calls.map(([options]) => options)).toEqual([
      { url: '/api/characters/delete', body: { ids: [17] } },
      { url: '/api/characters/folder/delete', body: { ids: [6] } },
    ]);
  });

  it('throws the API error from a write', async () => {
    mocked.delete.mockResolvedValue({ error: apiError });

    await expect(deleteCharacters([999])).rejects.toEqual(apiError);
  });
});
