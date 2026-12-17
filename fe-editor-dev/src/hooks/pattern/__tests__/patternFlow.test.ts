import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreatePatterns } from '@/hooks/pattern/useCreatePatterns';
import { useDeletePatterns } from '@/hooks/pattern/useDeletePatterns';
import { reorderPatternPayload, useReorderPattern } from '@/hooks/pattern/useReorderPattern';
import { useSearchPatterns } from '@/hooks/pattern/useSearchPatterns';
import { useUpdatePattern } from '@/hooks/pattern/useUpdatePattern';
import { usePattern } from '@/hooks/pattern/usePattern';
import { usePatternList } from '@/hooks/pattern/usePatternList';
import type { PatternRecord } from '@/types/element.types';

const toastDanger = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const BASE = `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/patterns`;

interface RecordedCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

function createFakePatternApi() {
  let nextId = 100;
  let patterns: PatternRecord[] = [];
  const calls: RecordedCall[] = [];

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const ok = (data: unknown) => json({ data, message: 'Success', timestamp: '' });
  const notFound = () =>
    json({ timestamp: '', statusCode: 404, error: 'Not Found', message: 'Pattern not found' }, 404);
  const sorted = () => [...patterns].sort((a, b) => a.numericalOrder - b.numericalOrder);
  const make = (name: string, mediaId: number, order: number): PatternRecord => ({
    id: nextId++,
    name,
    collectionId: COLLECTION_ID,
    contentHash: `hash-${name}`,
    format: 'png',
    width: 512,
    height: 512,
    hasAlpha: true,
    numericalOrder: order,
    media: {
      id: mediaId,
      fileUrl: `https://cdn/${name}.png`,
      fileName: `${name}.png`,
      mimeType: 'image/png',
      fileSize: 1,
    },
    thumbnailMedia: null,
    createdAt: '2026-09-17T00:00:00.000Z',
    updatedAt: '2026-09-17T00:00:00.000Z',
  });

  const handle = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const text = await request.text();
    const body = text ? JSON.parse(text) : undefined;
    const query = Object.fromEntries(url.searchParams);
    calls.push({ method: request.method, path: url.pathname, query, body });

    const path = url.pathname;
    if (!path.startsWith(BASE)) return notFound();
    const rest = path.slice(BASE.length);

    if (request.method === 'GET' && rest === '/list') {
      const page = Number(query.page ?? 1);
      const limit = Number(query.limit ?? 10);
      const all = sorted();
      const totalPages = Math.max(1, Math.ceil(all.length / limit));
      return ok({
        data: all.slice((page - 1) * limit, page * limit),
        pagination: { limit, currentPage: page, totalRecords: all.length, totalPages },
        timestamp: '',
      });
    }

    if (request.method === 'GET' && rest === '/search') {
      const keyword = (query.text ?? '').toLowerCase();
      return ok({ patterns: sorted().filter((v) => v.name.toLowerCase().includes(keyword)) });
    }

    if (request.method === 'POST' && rest === '/create') {
      const maxOrder = Math.max(0, ...patterns.map((v) => v.numericalOrder));
      const created = (body.patterns as Array<{ name: string; mediaId: number }>).map(
        (item, index) => make(item.name, item.mediaId, maxOrder + (index + 1) * 1000),
      );
      patterns = [...patterns, ...created];
      return ok(created);
    }

    if (request.method === 'PATCH' && rest === '/reorder') {
      const target = patterns.find((v) => v.id === body.patternId);
      if (!target) return notFound();
      const prev = body.prevOrder as number | undefined;
      const next = body.nextOrder as number | undefined;
      target.numericalOrder =
        prev !== undefined && next !== undefined
          ? (prev + next) / 2
          : prev !== undefined
            ? prev + 1000
            : (next as number) - 1000;
      return ok(target);
    }

    const updateMatch = rest.match(/^\/update\/(\d+)$/);
    if (request.method === 'PUT' && updateMatch) {
      const target = patterns.find((v) => v.id === Number(updateMatch[1]));
      if (!target) return notFound();
      Object.assign(target, body, { updatedAt: '2026-09-18T00:00:00.000Z' });
      return ok(target);
    }

    const deleteMatch = rest.match(/^\/delete\/(\d+)$/);
    if (request.method === 'DELETE' && deleteMatch) {
      const id = Number(deleteMatch[1]);
      if (!patterns.some((v) => v.id === id)) return notFound();
      patterns = patterns.filter((v) => v.id !== id);
      return new Response('', { status: 200 });
    }

    const detailMatch = rest.match(/^\/(\d+)$/);
    if (request.method === 'GET' && detailMatch) {
      const target = patterns.find((v) => v.id === Number(detailMatch[1]));
      return target ? ok(target) : notFound();
    }

    return notFound();
  };

  return {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
    calls,
    seed: (count: number) => {
      patterns = Array.from({ length: count }, (_, index) =>
        make(`seed-${index + 1}`, 500 + index, (index + 1) * 1000),
      );
      return sorted();
    },
  };
}

let api: ReturnType<typeof createFakePatternApi>;

beforeEach(() => {
  api = createFakePatternApi();
  vi.stubGlobal('fetch', api.fetch);
  toastDanger.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPatternFlow(search = '', detailId: number | null = null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  return renderHook(
    ({ text, id }: { text: string; id: number | null }) => ({
      list: usePatternList({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      search: useSearchPatterns(LIBRARY_ID, COLLECTION_ID, text),
      detail: usePattern(LIBRARY_ID, COLLECTION_ID, id ?? 0, { enabled: id !== null }),
      create: useCreatePatterns({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      update: useUpdatePattern({ libraryId: LIBRARY_ID }),
      remove: useDeletePatterns({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      reorder: useReorderPattern({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
    }),
    { wrapper, initialProps: { text: search, id: detailId } },
  );
}

const names = (patterns: PatternRecord[]) => patterns.map((v) => v.name);

describe('pattern flow end to end', () => {
  it('creates patterns and shows them in the list, search and detail', async () => {
    const { result, rerender } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));
    expect(result.current.list.patterns).toEqual([]);

    await act(() =>
      result.current.create.mutateAsync([
        { name: 'Floral', mediaId: 11 },
        { name: 'Stripes', mediaId: 12, width: 256, height: 256, hasAlpha: false },
      ]),
    );

    await waitFor(() => expect(names(result.current.list.patterns)).toEqual(['Floral', 'Stripes']));
    expect(result.current.list.totalRecords).toBe(2);
    expect(api.calls.find((call) => call.method === 'POST')?.body).toEqual({
      patterns: [
        { name: 'Floral', mediaId: 11 },
        { name: 'Stripes', mediaId: 12, width: 256, height: 256, hasAlpha: false },
      ],
    });

    const floral = result.current.list.patterns[0];
    rerender({ text: '  flo ', id: floral.id });

    await waitFor(() => expect(names(result.current.search.patterns)).toEqual(['Floral']));
    await waitFor(() => expect(result.current.detail.pattern?.name).toBe('Floral'));
    expect(api.calls.find((call) => call.path.endsWith('/search'))?.query).toEqual({
      text: 'flo',
    });
  });

  it('does not call search for a blank keyword', async () => {
    api.seed(2);
    const { result } = renderPatternFlow('   ');
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    expect(result.current.search.patterns).toEqual([]);
    expect(result.current.search.isLoading).toBe(false);
    expect(api.calls.some((call) => call.path.endsWith('/search'))).toBe(false);
  });

  it('loads the next page until every pattern is listed', async () => {
    api.seed(25);
    const { result } = renderPatternFlow();

    await waitFor(() => expect(result.current.list.patterns).toHaveLength(20));
    expect(result.current.list.hasNextPage).toBe(true);
    expect(result.current.list.totalRecords).toBe(25);

    await act(() => result.current.list.fetchNextPage());

    await waitFor(() => expect(result.current.list.patterns).toHaveLength(25));
    expect(result.current.list.hasNextPage).toBe(false);
    expect(
      api.calls.filter((call) => call.path.endsWith('/list')).map((call) => call.query),
    ).toEqual([
      { page: '1', limit: '20' },
      { page: '2', limit: '20' },
    ]);
  });

  it('renames a pattern and refreshes the list and detail', async () => {
    const [first] = api.seed(2);
    const { result } = renderPatternFlow('', first.id);
    await waitFor(() => expect(result.current.detail.pattern?.name).toBe('seed-1'));

    await act(() =>
      result.current.update.mutateAsync({
        collectionId: COLLECTION_ID,
        id: first.id,
        name: 'Renamed',
      }),
    );

    await waitFor(() => expect(result.current.detail.pattern?.name).toBe('Renamed'));
    await waitFor(() => expect(names(result.current.list.patterns)).toEqual(['Renamed', 'seed-2']));
    expect(api.calls.find((call) => call.method === 'PUT')).toMatchObject({
      path: `${BASE}/update/${first.id}`,
      body: { name: 'Renamed' },
    });
  });

  it('shows the API message when renaming a missing pattern', async () => {
    const { result } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    await act(async () => {
      await expect(
        result.current.update.mutateAsync({ collectionId: COLLECTION_ID, id: 999, name: 'x' }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    expect(toastDanger).toHaveBeenCalledWith('Pattern not found');
  });

  it('moves the last pattern to the top', async () => {
    api.seed(3);
    const { result } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.patterns).toHaveLength(3));

    // The moved item, read before the reorder: the list only re-renders after refetch settles.
    const moved = result.current.list.patterns[2];
    const body = reorderPatternPayload(result.current.list.patterns, 2, 0);
    await act(() => result.current.reorder.mutateAsync(body));
    await act(() => result.current.list.refetch());

    expect(api.calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      patternId: moved.id,
      nextId: body.nextId,
      nextOrder: 1000,
    });
    await waitFor(() =>
      expect(names(result.current.list.patterns)).toEqual(['seed-3', 'seed-1', 'seed-2']),
    );
  });

  it('moves a pattern between two others', async () => {
    api.seed(3);
    const { result } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.patterns).toHaveLength(3));

    await act(() =>
      result.current.reorder.mutateAsync(reorderPatternPayload(result.current.list.patterns, 0, 1)),
    );
    await act(() => result.current.list.refetch());

    await waitFor(() =>
      expect(names(result.current.list.patterns)).toEqual(['seed-2', 'seed-1', 'seed-3']),
    );
  });

  it('deletes selected patterns and refreshes the list', async () => {
    const [first, second] = api.seed(3);
    const { result } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.patterns).toHaveLength(3));

    await act(() => result.current.remove.mutateAsync([first.id, second.id]));

    await waitFor(() => expect(names(result.current.list.patterns)).toEqual(['seed-3']));
    expect(
      api.calls
        .filter((call) => call.method === 'DELETE')
        .map((call) => call.path)
        .sort(),
    ).toEqual([`${BASE}/delete/${first.id}`, `${BASE}/delete/${second.id}`]);
    expect(toastDanger).not.toHaveBeenCalled();
  });

  it('still refreshes the list when one delete in a batch fails', async () => {
    const [first] = api.seed(2);
    const { result } = renderPatternFlow();
    await waitFor(() => expect(result.current.list.patterns).toHaveLength(2));

    await act(async () => {
      await expect(result.current.remove.mutateAsync([first.id, 999])).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    expect(toastDanger).toHaveBeenCalledWith('Pattern not found');
    await waitFor(() => expect(names(result.current.list.patterns)).toEqual(['seed-2']));
  });
});
