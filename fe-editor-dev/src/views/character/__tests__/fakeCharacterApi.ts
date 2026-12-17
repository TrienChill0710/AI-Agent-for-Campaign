import type { CharacterFolderRecord, CharacterRecord } from '@/types/character.types';
import type { TagRecord } from '@/types/library.types';

export interface RecordedCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

const STAMP = '2026-09-21T04:04:27.000Z';

type Route = [
  method: string,
  pattern: RegExp,
  reply: (params: number[], body: any, url: URL) => Response,
];

/** An in-memory stand-in for the /api/characters endpoints of the character doc. */
export function createFakeCharacterApi() {
  let nextId = 100;
  let folders: Array<{ id: number; name: string; tags: TagRecord[] }> = [];
  let characters: CharacterRecord[] = [];
  const calls: RecordedCall[] = [];

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const ok = (data: unknown) => json({ data, message: 'Success', timestamp: '' });
  const notFound = () =>
    json({ timestamp: '', statusCode: 404, error: 'Not Found', message: 'Not found' }, 404);
  const page = (rows: unknown[]) =>
    ok({
      data: rows,
      pagination: { limit: 20, currentPage: 1, totalRecords: rows.length, totalPages: 1 },
      timestamp: '',
    });

  const inside = (folderId: number | null) =>
    characters.filter((character) => character.folderId === folderId);

  const folderDto = (folder: (typeof folders)[number]): CharacterFolderRecord => ({
    id: folder.id,
    shopId: 1,
    type: 'FOLDER',
    name: folder.name,
    characterCount: inside(folder.id).length,
    previewItems: inside(folder.id)
      .slice(0, 4)
      .map((character) => character.media),
    tags: folder.tags,
    createdAt: STAMP,
    updatedAt: STAMP,
  });

  const makeCharacter = (
    name: string,
    folderId: number | null,
    id = nextId++,
  ): CharacterRecord => ({
    id,
    shopId: 1,
    folderId,
    type: 'CHARACTER',
    name,
    format: 'png',
    media: {
      id: id + 1000,
      fileUrl: `https://cdn/${name}.png`,
      fileName: `${name}.png`,
      mimeType: 'image/png',
      fileSize: 1,
    },
    thumbnailMedia: null,
    tags: [],
    createdAt: STAMP,
    updatedAt: STAMP,
  });

  const matches = (name: string, url: URL) =>
    name.toLowerCase().includes((url.searchParams.get('search') ?? '').toLowerCase());

  const sorted = <T extends { name: string }>(rows: T[], url: URL) => {
    if (url.searchParams.get('orderBy') !== 'name') return rows;
    const direction = url.searchParams.get('orderDirection') === 'DESC' ? -1 : 1;
    return [...rows].sort((a, b) => a.name.localeCompare(b.name) * direction);
  };

  const folderOf = (id: number) => folders.find((folder) => folder.id === id);
  const characterOf = (id: number) => characters.find((character) => character.id === id);
  const setTags = (target: { tags: TagRecord[] }, body: any) => {
    const kept = target.tags.filter((tag) => (body.tagIds ?? []).includes(tag.id));
    target.tags = body.tagName ? [...kept, { id: nextId++, name: body.tagName }] : kept;
    return ok(target.tags);
  };

  const routes: Route[] = [
    ['GET', /^\/api\/tags\/list$/, () => page([])],
    [
      'GET',
      /^\/api\/characters\/list$/,
      (_, __, url) =>
        page(
          sorted(
            [...folders.map(folderDto), ...inside(null)].filter((entry) =>
              matches(entry.name, url),
            ),
            url,
          ),
        ),
    ],
    [
      'GET',
      /^\/api\/characters\/folder\/(\d+)\/characters$/,
      ([id], __, url) =>
        folderOf(id)
          ? page(
              sorted(
                inside(id).filter((entry) => matches(entry.name, url)),
                url,
              ),
            )
          : notFound(),
    ],
    [
      'GET',
      /^\/api\/characters\/folder\/(\d+)$/,
      ([id]) => {
        const folder = folderOf(id);
        return folder ? ok(folderDto(folder)) : notFound();
      },
    ],
    [
      'POST',
      /^\/api\/characters\/folder\/create$/,
      (_, body) => {
        const folder = { id: nextId++, name: body.name, tags: [] };
        folders = [...folders, folder];
        return ok(folderDto(folder));
      },
    ],
    [
      'PUT',
      /^\/api\/characters\/folder\/update\/(\d+)$/,
      ([id], body) => {
        const folder = folderOf(id);
        if (!folder) return notFound();
        folder.name = body.name;
        return ok(folderDto(folder));
      },
    ],
    [
      'POST',
      /^\/api\/characters\/folder\/add-tags\/(\d+)$/,
      ([id], body) => {
        const folder = folderOf(id);
        return folder ? setTags(folder, body) : notFound();
      },
    ],
    [
      'POST',
      /^\/api\/characters\/folder\/duplicate\/(\d+)$/,
      ([id]) => {
        const source = folderOf(id);
        if (!source) return notFound();
        const copy = { id: nextId++, name: `${source.name} (copy)`, tags: [...source.tags] };
        folders = [...folders, copy];
        characters = [
          ...characters,
          ...inside(source.id).map((character) => makeCharacter(character.name, copy.id)),
        ];
        return ok(folderDto(copy));
      },
    ],
    [
      'DELETE',
      /^\/api\/characters\/folder\/delete$/,
      (_, body) => {
        folders = folders.filter((folder) => !body.ids.includes(folder.id));
        characters = characters.filter((character) => !body.ids.includes(character.folderId ?? -1));
        return ok(null);
      },
    ],
    [
      'POST',
      /^\/api\/characters\/duplicate$/,
      (_, body) => {
        const copies = (body.ids as number[]).map((id) => {
          const source = characterOf(id) as CharacterRecord;
          return makeCharacter(`${source.name} (copy)`, source.folderId);
        });
        characters = [...characters, ...copies];
        return ok(copies);
      },
    ],
    [
      'POST',
      /^\/api\/characters\/move-to-folder$/,
      (_, body) => {
        const folder = folderOf(body.folderId);
        if (!folder) return notFound();
        for (const character of characters) {
          if (body.characterIds.includes(character.id)) character.folderId = folder.id;
        }
        return ok(folderDto(folder));
      },
    ],
    [
      'POST',
      /^\/api\/characters\/remove-from-folder$/,
      (_, body) => {
        for (const character of characters) {
          if (body.characterIds.includes(character.id)) character.folderId = null;
        }
        return ok(null);
      },
    ],
    [
      'DELETE',
      /^\/api\/characters\/delete$/,
      (_, body) => {
        characters = characters.filter((character) => !body.ids.includes(character.id));
        return ok(null);
      },
    ],
    [
      'POST',
      /^\/api\/characters\/add-tags\/(\d+)$/,
      ([id], body) => {
        const character = characterOf(id);
        return character ? setTags(character, body) : notFound();
      },
    ],
    [
      'PUT',
      /^\/api\/characters\/update\/(\d+)$/,
      ([id], body) => {
        const character = characterOf(id);
        if (!character) return notFound();
        if (body.name) character.name = body.name;
        if ('thumbnailMediaId' in body) {
          character.thumbnailMedia = body.thumbnailMediaId
            ? { ...character.media, id: body.thumbnailMediaId, fileUrl: 'https://cdn/thumb.png' }
            : null;
        }
        return ok(character);
      },
    ],
    [
      'GET',
      /^\/api\/characters\/(\d+)$/,
      ([id]) => {
        const character = characterOf(id);
        return character ? ok(character) : notFound();
      },
    ],
  ];

  const handle = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const text = await request.text();
    const body = text ? JSON.parse(text) : undefined;
    calls.push({
      method: request.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      body,
    });

    for (const [method, pattern, reply] of routes) {
      const match = request.method === method ? url.pathname.match(pattern) : null;
      if (match) return reply(match.slice(1).map(Number), body, url);
    }
    return notFound();
  };

  return {
    calls,
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
    addFolder: (name: string, tags: TagRecord[] = [], id = nextId++) => {
      folders = [...folders, { id, name, tags }];
      return id;
    },
    addCharacter: (name: string, folderId: number | null = null, id = nextId++) => {
      characters = [...characters, makeCharacter(name, folderId, id)];
      return id;
    },
    folderNames: () => folders.map((folder) => folder.name),
    namesIn: (folderId: number | null) => inside(folderId).map((character) => character.name),
    character: (id: number) => characterOf(id),
    folderTags: (id: number) => folderOf(id)?.tags.map((tag) => tag.name),
  };
}
