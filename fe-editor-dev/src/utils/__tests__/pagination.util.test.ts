import { describe, expect, it } from 'vitest';
import { nextPageParam } from '@/utils/pagination.util';

const page = (currentPage: number, totalPages: number, nextPage?: number) => ({
  limit: 10,
  currentPage,
  totalPages,
  totalRecords: totalPages * 10,
  ...(nextPage ? { nextPage } : {}),
});

describe('nextPageParam', () => {
  it('asks for the following page while pages remain', () => {
    expect(nextPageParam(page(1, 3))).toBe(2);
  });

  it('stops on the last page', () => {
    expect(nextPageParam(page(3, 3))).toBeUndefined();
  });

  it('prefers the nextPage the API sends', () => {
    expect(nextPageParam(page(1, 5, 4))).toBe(4);
  });

  it('stops when there is no pagination at all', () => {
    expect(nextPageParam(undefined)).toBeUndefined();
  });
});
