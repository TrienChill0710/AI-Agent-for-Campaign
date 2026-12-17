import type { OffsetPagination } from '@/types/api.types';

export function nextPageParam(pagination?: OffsetPagination): number | undefined {
  if (!pagination) return undefined;
  if (pagination.nextPage) return pagination.nextPage;

  return pagination.currentPage < pagination.totalPages ? pagination.currentPage + 1 : undefined;
}

const withoutOrder = (queryKey: readonly unknown[]) =>
  JSON.stringify(
    queryKey.map((part) =>
      part && typeof part === 'object'
        ? { ...(part as Record<string, unknown>), orderBy: undefined, orderDirection: undefined }
        : part,
    ),
  );

export const keepListWhileReordering =
  (queryKey: readonly unknown[]) =>
  <T>(previous: T | undefined, previousQuery?: { queryKey: readonly unknown[] }) =>
    previous && previousQuery && withoutOrder(previousQuery.queryKey) === withoutOrder(queryKey)
      ? previous
      : undefined;
