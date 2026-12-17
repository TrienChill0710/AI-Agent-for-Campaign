import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AssetSearchResultsGrid from '@/components/assets/AssetSearchResultsGrid';
import type { AssetListSearch } from '@/hooks/assets/useAssetListSearch';
import type { AssetListSearchRow } from '@/lib/services/assetListSearch.service';

const push = vi.fn();
vi.mock('@/hooks/assets/useLibraryCardActions', () => ({
  useLibraryCardActions: () => ({ rename: vi.fn(), duplicate: vi.fn(), remove: vi.fn() }),
}));
vi.mock('@/hooks/assets/useSearchResultMove', () => ({
  useResultCollectionMove: () => ({ move: undefined, source: null }),
  useResultItemMove: () => ({ move: undefined, source: null }),
}));
vi.mock('@/hooks/assets/useSearchResultItemActions', () => ({
  useSearchResultItemActions: () => ({}),
}));
vi.mock('@/hooks/assets/useCollectionCardActions', () => ({
  useCollectionCardActions: () => ({ rename: vi.fn(), duplicate: vi.fn(), remove: vi.fn() }),
}));

class FixedWidthObserver {
  constructor(private readonly report: ResizeObserverCallback) {}
  observe() {
    this.report(
      [{ contentRect: { width: 1200 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  disconnect() {}
}
globalThis.ResizeObserver = FixedWidthObserver as unknown as typeof ResizeObserver;
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/assets/AssetFolderCard', () => ({
  default: ({ item, href }: { item: { name: string }; href: string }) => (
    <a href={href}>{item.name}</a>
  ),
}));
vi.mock('@/components/assets/AssetCollectionCard', () => ({
  default: ({ item, href }: { item: { name: string; countLabel: string }; href: string }) => (
    <a href={href}>{`${item.name} · ${item.countLabel}`}</a>
  ),
}));
vi.mock('@/components/assets/AssetItemCard', () => ({
  default: ({ item, onPress }: { item: { name: string }; onPress: () => void }) => (
    <button type='button' onClick={onPress}>
      {item.name}
    </button>
  ),
}));
vi.mock('@/components/assets/AssetGrid', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/assets/AssetInfiniteScroll', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/assets/AssetGridSkeleton', () => ({
  default: () => <div role='status'>Loading</div>,
}));
vi.mock('@/assets/images/common/folder-empty.svg', () => ({ default: () => null }));

const paging = { hasNextPage: false, isFetchingNextPage: false, fetchNextPage: vi.fn() };
const searchOf = (rows: AssetListSearchRow[], state: Partial<AssetListSearch> = {}) =>
  ({
    type: 'clipart',
    rows,
    isLoading: false,
    isError: false,
    paging,
    keyword: 'cat',
    submit: vi.fn(),
    ...state,
  }) as AssetListSearch;

const renderGrid = (search: AssetListSearch) =>
  render(
    <AssetSearchResultsGrid
      search={search}
      itemNoun='clipart'
      libraryHref={(id) => `/lib/${id}`}
      collectionHref={(libraryId, id) => `/lib/${libraryId}/col/${id}`}
    />,
  );

beforeEach(() => push.mockClear());

describe('AssetSearchResultsGrid', () => {
  it('shows libraries, collections and items in the order the API sent them', () => {
    const { container } = renderGrid(
      searchOf([
        {
          kind: 'item',
          id: 3,
          name: 'Black cat',
          assetType: 'clipart',
          libraryId: 1,
          collectionId: 2,
        },
        { kind: 'library', id: 1, name: 'Cat ears', assetType: 'clipart' },
        {
          kind: 'collection',
          id: 2,
          name: 'Cats',
          assetType: 'clipart',
          libraryId: 1,
          itemsCount: 10,
        },
      ]),
    );

    const names = [...container.querySelectorAll('a, button')].map((el) => el.textContent);
    expect(names).toEqual(['Black cat', 'Cat ears', 'Cats · 10 cliparts']);
    expect(screen.getByRole('link', { name: 'Cat ears' })).toHaveAttribute('href', '/lib/1');
    expect(screen.getByRole('link', { name: /Cats/ })).toHaveAttribute('href', '/lib/1/col/2');
  });

  it('opens the collection holding an item', () => {
    renderGrid(
      searchOf([
        {
          kind: 'item',
          id: 3,
          name: 'Black cat',
          assetType: 'clipart',
          libraryId: 1,
          collectionId: 2,
        },
      ]),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Black cat' }));
    expect(push).toHaveBeenCalledWith('/lib/1/col/2');
  });

  it('says when nothing matches, and when the search failed', () => {
    const { rerender } = renderGrid(searchOf([]));
    expect(screen.getByText('No results found')).toBeInTheDocument();

    rerender(
      <AssetSearchResultsGrid
        search={searchOf([], { isError: true })}
        itemNoun='clipart'
        libraryHref={(id) => `/lib/${id}`}
        collectionHref={(libraryId, id) => `/lib/${libraryId}/col/${id}`}
      />,
    );
    expect(screen.getByText('Search failed. Please try again.')).toBeInTheDocument();
  });
});
