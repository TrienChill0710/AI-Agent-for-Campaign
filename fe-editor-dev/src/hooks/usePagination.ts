import { useState } from 'react';

export interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
}

export interface UsePaginationResult {
  page: number;
  pageSize: number;
  onChange: (page: number, pageSize: number) => void;
  resetPage: () => void;
}

/**
 * Local page/pageSize state shared by list screens that page through a
 * server-fetched result set (order list, billing history, ...). Does not
 * track `total` — that always comes back from the fetch response, so callers
 * read it off their query hook instead of duplicating it here.
 */
export default function usePagination(options: UsePaginationOptions = {}): UsePaginationResult {
  const { initialPage = 1, initialPageSize = 10 } = options;

  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const onChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage);
    setPageSize(nextPageSize);
  };

  const resetPage = () => setPage(1);

  return { page, pageSize, onChange, resetPage };
}
