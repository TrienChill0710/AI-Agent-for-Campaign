import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateColors } from '@/hooks/color/useCreateColors';
import { useDeleteColors } from '@/hooks/color/useDeleteColors';
import { reorderColorPayload, useReorderColor } from '@/hooks/color/useReorderColor';
import { useSearchColors } from '@/hooks/color/useSearchColors';
import { useUpdateColor } from '@/hooks/color/useUpdateColor';
import { useColor } from '@/hooks/color/useColor';
import { useColorList } from '@/hooks/color/useColorList';
import type { ColorRecord, CreateColorItem } from '@/types/element.types';

const toastDanger = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

const LIBRARY_ID = 3;
const COLLECTION_ID = 7;
const BASE = `/api/libraries/${LIBRARY_ID}/collections/${COLLECTION_ID}/colors`;

interface RecordedCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

function createFakeColorApi() {
  let nextId = 100;
  let colors: ColorRecord[] = [];
  const calls: RecordedCall[] = [];

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const ok = (data: unknown) => json({ data, message: 'Success', timestamp: '' });
  const notFound = () =>
    json({ timestamp: '', statusCode: 404, error: 'Not Found', message: 'Color not found' }, 404);
  const sorted = () => [...colors].sort((a, b) => a.numericalOrder - b.numericalOrder);
  const make = (item: CreateColorItem, order: number): ColorRecord => ({
    id: nextId++,
    name: item.name,
    collectionId: COLLECTION_ID,
    fillType: item.fillType,
    solidHex: item.solidHex ?? null,
    solidOpacity: item.solidOpacity ?? null,
    gradientType: item.gradientType ?? null,
    gradientAngle: item.gradientAngle ?? null,
    gradientStops: item.gradientStops ?? null,
    numericalOrder: order,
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
      return ok({ colors: sorted().filter((v) => v.name.toLowerCase().includes(keyword)) });
    }

    if (request.method === 'POST' && rest === '/create') {
      const maxOrder = Math.max(0, ...colors.map((v) => v.numericalOrder));
      const created = (body.colors as CreateColorItem[]).map((item, index) =>
        make(item, maxOrder + (index + 1) * 1000),
      );
      colors = [...colors, ...created];
      return ok(created);
    }

    if (request.method === 'PATCH' && rest === '/reorder') {
      const target = colors.find((v) => v.id === body.colorId);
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
      const target = colors.find((v) => v.id === Number(updateMatch[1]));
      if (!target) return notFound();
      Object.assign(target, body, { updatedAt: '2026-09-18T00:00:00.000Z' });
      return ok(target);
    }

    const deleteMatch = rest.match(/^\/delete\/(\d+)$/);
    if (request.method === 'DELETE' && deleteMatch) {
      const id = Number(deleteMatch[1]);
      if (!colors.some((v) => v.id === id)) return notFound();
      colors = colors.filter((v) => v.id !== id);
      return new Response('', { status: 200 });
    }

    const detailMatch = rest.match(/^\/(\d+)$/);
    if (request.method === 'GET' && detailMatch) {
      const target = colors.find((v) => v.id === Number(detailMatch[1]));
      return target ? ok(target) : notFound();
    }

    return notFound();
  };

  return {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      handle(input instanceof Request ? input : new Request(input, init)),
    calls,
    seed: (count: number) => {
      colors = Array.from({ length: count }, (_, index) =>
        make(
          { name: `seed-${index + 1}`, fillType: 'solid', solidHex: '#000000', solidOpacity: 100 },
          (index + 1) * 1000,
        ),
      );
      return sorted();
    },
  };
}

let api: ReturnType<typeof createFakeColorApi>;

beforeEach(() => {
  api = createFakeColorApi();
  vi.stubGlobal('fetch', api.fetch);
  toastDanger.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderColorFlow(search = '', detailId: number | null = null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  return renderHook(
    ({ text, id }: { text: string; id: number | null }) => ({
      list: useColorList({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      search: useSearchColors(LIBRARY_ID, COLLECTION_ID, text),
      detail: useColor(LIBRARY_ID, COLLECTION_ID, id ?? 0, { enabled: id !== null }),
      create: useCreateColors({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      update: useUpdateColor({ libraryId: LIBRARY_ID }),
      remove: useDeleteColors({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
      reorder: useReorderColor({ libraryId: LIBRARY_ID, collectionId: COLLECTION_ID }),
    }),
    { wrapper, initialProps: { text: search, id: detailId } },
  );
}

const names = (colors: ColorRecord[]) => colors.map((v) => v.name);

describe('color flow end to end', () => {
  it('creates colors and shows them in the list, search and detail', async () => {
    const { result, rerender } = renderColorFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));
    expect(result.current.list.colors).toEqual([]);

    await act(() =>
      result.current.create.mutateAsync([
        { name: 'Orange', fillType: 'solid', solidHex: '#FF5733', solidOpacity: 100 },
        {
          name: 'Sunset',
          fillType: 'gradient',
          gradientType: 'linear',
          gradientAngle: 90,
          gradientStops: [
            { position: 0, hex: '#FF0000', opacity: 100 },
            { position: 100, hex: '#0000FF', opacity: 100 },
          ],
        },
      ]),
    );

    await waitFor(() => expect(names(result.current.list.colors)).toEqual(['Orange', 'Sunset']));
    expect(result.current.list.totalRecords).toBe(2);
    expect(api.calls.find((call) => call.method === 'POST')?.body).toEqual({
      colors: [
        { name: 'Orange', fillType: 'solid', solidHex: '#FF5733', solidOpacity: 100 },
        {
          name: 'Sunset',
          fillType: 'gradient',
          gradientType: 'linear',
          gradientAngle: 90,
          gradientStops: [
            { position: 0, hex: '#FF0000', opacity: 100 },
            { position: 100, hex: '#0000FF', opacity: 100 },
          ],
        },
      ],
    });

    const orange = result.current.list.colors[0];
    rerender({ text: '  ora ', id: orange.id });

    await waitFor(() => expect(names(result.current.search.colors)).toEqual(['Orange']));
    await waitFor(() => expect(result.current.detail.color?.name).toBe('Orange'));
    expect(api.calls.find((call) => call.path.endsWith('/search'))?.query).toEqual({
      text: 'ora',
    });
  });

  it('does not call search for a blank keyword', async () => {
    api.seed(2);
    const { result } = renderColorFlow('   ');
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    expect(result.current.search.colors).toEqual([]);
    expect(result.current.search.isLoading).toBe(false);
    expect(api.calls.some((call) => call.path.endsWith('/search'))).toBe(false);
  });

  it('loads the next page until every color is listed', async () => {
    api.seed(25);
    const { result } = renderColorFlow();

    await waitFor(() => expect(result.current.list.colors).toHaveLength(20));
    expect(result.current.list.hasNextPage).toBe(true);
    expect(result.current.list.totalRecords).toBe(25);

    await act(() => result.current.list.fetchNextPage());

    await waitFor(() => expect(result.current.list.colors).toHaveLength(25));
    expect(result.current.list.hasNextPage).toBe(false);
    expect(
      api.calls.filter((call) => call.path.endsWith('/list')).map((call) => call.query),
    ).toEqual([
      { page: '1', limit: '20' },
      { page: '2', limit: '20' },
    ]);
  });

  it('renames a color and refreshes the list and detail', async () => {
    const [first] = api.seed(2);
    const { result } = renderColorFlow('', first.id);
    await waitFor(() => expect(result.current.detail.color?.name).toBe('seed-1'));

    await act(() =>
      result.current.update.mutateAsync({
        collectionId: COLLECTION_ID,
        id: first.id,
        name: 'Renamed',
        solidHex: '#00FF00',
        solidOpacity: 50,
      }),
    );

    await waitFor(() => expect(result.current.detail.color?.name).toBe('Renamed'));
    expect(result.current.detail.color).toMatchObject({ solidHex: '#00FF00', solidOpacity: 50 });
    await waitFor(() => expect(names(result.current.list.colors)).toEqual(['Renamed', 'seed-2']));
    expect(api.calls.find((call) => call.method === 'PUT')).toMatchObject({
      path: `${BASE}/update/${first.id}`,
      body: { name: 'Renamed', solidHex: '#00FF00', solidOpacity: 50 },
    });
  });

  it('shows the API message when renaming a missing color', async () => {
    const { result } = renderColorFlow();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    await act(async () => {
      await expect(
        result.current.update.mutateAsync({ collectionId: COLLECTION_ID, id: 999, name: 'x' }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    expect(toastDanger).toHaveBeenCalledWith('Color not found');
  });

  it('moves the last color to the top', async () => {
    api.seed(3);
    const { result } = renderColorFlow();
    await waitFor(() => expect(result.current.list.colors).toHaveLength(3));

    // The moved item, read before the reorder: the list only re-renders after refetch settles.
    const moved = result.current.list.colors[2];
    const body = reorderColorPayload(result.current.list.colors, 2, 0);
    await act(() => result.current.reorder.mutateAsync(body));
    await act(() => result.current.list.refetch());

    expect(api.calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      colorId: moved.id,
      nextId: body.nextId,
      nextOrder: 1000,
    });
    await waitFor(() =>
      expect(names(result.current.list.colors)).toEqual(['seed-3', 'seed-1', 'seed-2']),
    );
  });

  it('moves a color between two others', async () => {
    api.seed(3);
    const { result } = renderColorFlow();
    await waitFor(() => expect(result.current.list.colors).toHaveLength(3));

    await act(() =>
      result.current.reorder.mutateAsync(reorderColorPayload(result.current.list.colors, 0, 1)),
    );
    await act(() => result.current.list.refetch());

    await waitFor(() =>
      expect(names(result.current.list.colors)).toEqual(['seed-2', 'seed-1', 'seed-3']),
    );
  });

  it('deletes selected colors and refreshes the list', async () => {
    const [first, second] = api.seed(3);
    const { result } = renderColorFlow();
    await waitFor(() => expect(result.current.list.colors).toHaveLength(3));

    await act(() => result.current.remove.mutateAsync([first.id, second.id]));

    await waitFor(() => expect(names(result.current.list.colors)).toEqual(['seed-3']));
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
    const { result } = renderColorFlow();
    await waitFor(() => expect(result.current.list.colors).toHaveLength(2));

    await act(async () => {
      await expect(result.current.remove.mutateAsync([first.id, 999])).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    expect(toastDanger).toHaveBeenCalledWith('Color not found');
    await waitFor(() => expect(names(result.current.list.colors)).toEqual(['seed-2']));
  });
});
