import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useMoveAssets } from '@/hooks/assets/useMoveAssets';
import { useMoveCollections } from '@/hooks/assets/useMoveCollections';

const toast = vi.hoisted(() => ({ danger: vi.fn(), success: vi.fn(), warn: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));

const service = vi.hoisted(() => ({
  moveCollections: vi.fn(
    async (_libraryId: unknown, body: { collectionIds: number[] }) => body.collectionIds,
  ),
  moveAssets: vi.fn(
    async (
      _type: unknown,
      _libraryId: unknown,
      _collectionId: unknown,
      body: { assetIds: number[] },
    ) => body.assetIds,
  ),
}));
vi.mock('@/lib/services/assetMove.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/services/assetMove.service')>()),
  ...service,
}));

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { mutations: { retry: false } } }) },
    children,
  );

const ids = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe('moving collections', () => {
  it('sends unique ids only', async () => {
    const { result } = renderHook(() => useMoveCollections({ libraryId: 1 }), { wrapper });

    await result.current.move([3, 3, '4'], 9);

    expect(service.moveCollections).toHaveBeenCalledWith(1, {
      collectionIds: [3, 4],
      targetLibraryId: 9,
    });
  });

  it('refuses more ids than the API takes', async () => {
    service.moveCollections.mockClear();
    const { result } = renderHook(() => useMoveCollections({ libraryId: 1 }), { wrapper });

    const moved = await result.current.move(ids(101), 9);

    expect(moved).toBe(false);
    expect(service.moveCollections).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledWith('A move takes at most 100 items at a time.');
  });

  it('takes exactly the limit', async () => {
    service.moveCollections.mockClear();
    const { result } = renderHook(() => useMoveCollections({ libraryId: 1 }), { wrapper });

    expect(await result.current.move(ids(100), 9)).toBe(true);
    expect(service.moveCollections).toHaveBeenCalledTimes(1);
  });
});

describe('moving items', () => {
  it('refuses more ids than the API takes', async () => {
    service.moveAssets.mockClear();
    const { result } = renderHook(
      () => useMoveAssets({ type: 'vector', libraryId: 1, collectionId: 2 }),
      { wrapper },
    );

    expect(await result.current.move(ids(101), 3)).toBe(false);
    expect(service.moveAssets).not.toHaveBeenCalled();
  });
});
