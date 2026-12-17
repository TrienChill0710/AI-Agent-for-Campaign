import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateVectors } from '@/hooks/vector/useCreateVectors';
import { useDeleteVectors } from '@/hooks/vector/useDeleteVectors';
import { reorderVectorPayload, useReorderVector } from '@/hooks/vector/useReorderVector';
import { useSearchVectors } from '@/hooks/vector/useSearchVectors';
import { useUpdateVector } from '@/hooks/vector/useUpdateVector';
import { useVector } from '@/hooks/vector/useVector';
import { useVectorList } from '@/hooks/vector/useVectorList';
import type { VectorRecord } from '@/types/element.types';

const toastDanger = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const BASE = `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/vectors`;

interface RecordedCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

function createFakeVectorApi() {
  let nextId = 100;
  let vectors: VectorRecord[] = [];
  const calls: RecordedCall[] = [];

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const ok = (data: unknown) => json({ data, message: 'Success', timestamp: '' });
  const notFound = () =>
    json({ timestamp: '', statusCode: 404, error: 'Not Found', message: 'Vector not found' }, 404);
  const sorted = () => [...vectors].sort((a, b) => a.numericalOrder - b.numericalOrder);
  const make = (name: string, mediaId: number, order: number): VectorRecord => ({
    id: nextId++,
    name,
    collectionId: COLLECTION_ID,
    contentHash: `hash-${name}`,
    format: 'svg',
    colorType: 'single_color',
    metadata: null,
    numericalOrder: order,
    media: {
      id: mediaId,
      fileUrl: `https://cdn/${name}.svg`,
      fileName: `${name}.svg`,
      mimeType: 'image/svg+xml',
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
      return ok({ vectors: sorted().filter((v) => v.name.toLowerCase().includes(keyword)) });
    }

    if (request.method === 'POST' && rest === '/create') {
      const maxOrder = Math.max(0, ...vectors.map((v) => v.numericalOrder));
      const created = (body.vectors as Array<{ name: string; mediaId: number }>).map(
        (item, index) => make(item.name, item.mediaId, maxOrder + (index + 1) * 1000),
      );
      vectors = [...vectors, ...created];
      return ok(created);
    }

    if (request.method === 'PATCH' && rest === '/reorder') {
      const target = vectors.find((v) => v.id === body.vectorId);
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
      const target = vectors.find((v) => v.id === Number(updateMatch[1]));
      if (!target) return notFound();
      Object.assign(target, body, { updatedAt: '2026-09-18T00:00:00.000Z' });
      return ok(target);
    }

    const deleteMatch = rest.match(/^\/delete\/(\d+)$/);
    if (request.method === 'DELETE' && deleteMatch) {
      const id = Number(deleteMatch[1]);
      if (!vectors.some((v) => v.id === id)) return notFound();
      vectors = vectors.filter((v) => v.id !== id);
      return new Response('', { status: 200 });
    }

    const detailMatch = rest.match(/^\/(\d+)$/);
    if (request.method === 'GET' && detailMatch) {
      const target = vectors.find((v) => v.id === Number(detailMatch[1]));
      return target ? ok(target) : notFound();
    }

    return notFound();
  };

  return {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
    calls,
    seed: (count: number) => {
      vectors = Array.from({ length: count }, (_, index) =>
        make(`seed-${index + 1}`, 500 + index, (index + 1) * 1000),
      );
      return sorted();
    },
  };
}

let api: ReturnType<typeof createFakeVectorApi>;

beforeEach(() => {
  api = createFakeVectorApi();
  vi.stubGlobal('fetch', api.fetch);
  toastDanger.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderVectorFlow(search = '', detailId: number | null = null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  return renderHook(
    ({ text, id }: { text: string; id: number | null }) => ({
      list: useVectorList({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      search: useSearchVectors(LIBRARY_ID, COLLECTION_ID, text),
      detail: useVector(LIBRARY_ID, COLLECTION_ID, id ?? 0, { enabled: id !== null }),
      create: useCreateVectors({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      update: useUpdateVector({ libraryId: LIBRARY_ID }),
      remove: useDeleteVectors({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      reorder: useReorderVector({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
    }),
    { wrapper, initialProps: { text: search, id: detailId } },
  );
}

const names = (vectors: VectorRecord[]) => vectors.map((v) => v.name);

describe('vector flow end to end', () => {
  it('creates vectors and shows them in the list, search and detail', async () => {
    const { result, rerender } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));
    expect(result.current.list.vectors).toEqual([]);

    await act(() =>
      result.current.create.mutateAsync([
        { name: 'Arrow', mediaId: 11 },
        { name: 'Star', mediaId: 12, colorType: 'multi_color' },
      ]),
    );

    await waitFor(() => expect(names(result.current.list.vectors)).toEqual(['Arrow', 'Star']));
    expect(result.current.list.totalRecords).toBe(2);
    expect(api.calls.find((call) => call.method === 'POST')?.body).toEqual({
      vectors: [
        { name: 'Arrow', mediaId: 11 },
        { name: 'Star', mediaId: 12, colorType: 'multi_color' },
      ],
    });

    const arrow = result.current.list.vectors[0];
    rerender({ text: '  arr ', id: arrow.id });

    await waitFor(() => expect(names(result.current.search.vectors)).toEqual(['Arrow']));
    await waitFor(() => expect(result.current.detail.vector?.name).toBe('Arrow'));
    expect(api.calls.find((call) => call.path.endsWith('/search'))?.query).toEqual({
      text: 'arr',
    });
  });

  it('does not call search for a blank keyword', async () => {
    api.seed(2);
    const { result } = renderVectorFlow('   ');
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    expect(result.current.search.vectors).toEqual([]);
    expect(result.current.search.isLoading).toBe(false);
    expect(api.calls.some((call) => call.path.endsWith('/search'))).toBe(false);
  });

  it('loads the next page until every vector is listed', async () => {
    api.seed(25);
    const { result } = renderVectorFlow();

    await waitFor(() => expect(result.current.list.vectors).toHaveLength(20));
    expect(result.current.list.hasNextPage).toBe(true);
    expect(result.current.list.totalRecords).toBe(25);

    await act(() => result.current.list.fetchNextPage());

    await waitFor(() => expect(result.current.list.vectors).toHaveLength(25));
    expect(result.current.list.hasNextPage).toBe(false);
    expect(
      api.calls.filter((call) => call.path.endsWith('/list')).map((call) => call.query),
    ).toEqual([
      { page: '1', limit: '20' },
      { page: '2', limit: '20' },
    ]);
  });

  it('renames a vector and refreshes the list and detail', async () => {
    const [first] = api.seed(2);
    const { result } = renderVectorFlow('', first.id);
    await waitFor(() => expect(result.current.detail.vector?.name).toBe('seed-1'));

    await act(() =>
      result.current.update.mutateAsync({
        collectionId: COLLECTION_ID,
        id: first.id,
        name: 'Renamed',
        colorType: 'multi_color',
      }),
    );

    await waitFor(() => expect(result.current.detail.vector?.name).toBe('Renamed'));
    expect(result.current.detail.vector?.colorType).toBe('multi_color');
    await waitFor(() => expect(names(result.current.list.vectors)).toEqual(['Renamed', 'seed-2']));
    expect(api.calls.find((call) => call.method === 'PUT')).toMatchObject({
      path: `${BASE}/update/${first.id}`,
      body: { name: 'Renamed', colorType: 'multi_color' },
    });
  });

  it('shows the API message when renaming a missing vector', async () => {
    const { result } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    await act(async () => {
      await expect(
        result.current.update.mutateAsync({ collectionId: COLLECTION_ID, id: 999, name: 'x' }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    expect(toastDanger).toHaveBeenCalledWith('Vector not found');
  });

  it('moves the last vector to the top', async () => {
    api.seed(3);
    const { result } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.vectors).toHaveLength(3));

    // The moved item, read before the reorder: the list only re-renders after refetch settles.
    const moved = result.current.list.vectors[2];
    const body = reorderVectorPayload(result.current.list.vectors, 2, 0);
    await act(() => result.current.reorder.mutateAsync(body));
    await act(() => result.current.list.refetch());

    expect(api.calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      vectorId: moved.id,
      nextId: body.nextId,
      nextOrder: 1000,
    });
    await waitFor(() =>
      expect(names(result.current.list.vectors)).toEqual(['seed-3', 'seed-1', 'seed-2']),
    );
  });

  it('moves a vector between two others', async () => {
    api.seed(3);
    const { result } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.vectors).toHaveLength(3));

    await act(() =>
      result.current.reorder.mutateAsync(reorderVectorPayload(result.current.list.vectors, 0, 1)),
    );
    await act(() => result.current.list.refetch());

    await waitFor(() =>
      expect(names(result.current.list.vectors)).toEqual(['seed-2', 'seed-1', 'seed-3']),
    );
  });

  it('deletes selected vectors and refreshes the list', async () => {
    const [first, second] = api.seed(3);
    const { result } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.vectors).toHaveLength(3));

    await act(() => result.current.remove.mutateAsync([first.id, second.id]));

    await waitFor(() => expect(names(result.current.list.vectors)).toEqual(['seed-3']));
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
    const { result } = renderVectorFlow();
    await waitFor(() => expect(result.current.list.vectors).toHaveLength(2));

    await act(async () => {
      await expect(result.current.remove.mutateAsync([first.id, 999])).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    expect(toastDanger).toHaveBeenCalledWith('Vector not found');
    await waitFor(() => expect(names(result.current.list.vectors)).toEqual(['seed-2']));
  });
});
