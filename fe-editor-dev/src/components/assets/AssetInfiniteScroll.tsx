'use client';

import type { ReactNode } from 'react';
import { LoadMoreSentinel } from '@/components/common/InfiniteScroll';

interface AssetInfiniteScrollProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  children: ReactNode;
}

export default function AssetInfiniteScroll({ children, ...paging }: AssetInfiniteScrollProps) {
  return (
    <>
      {children}
      <LoadMoreSentinel {...paging} className='h-2' loadingComponent={null} />
      {paging.hasNextPage && (
        <div className='flex h-14 items-center justify-center'>
          {paging.isFetchingNextPage && (
            <div
              role='status'
              aria-label='Loading more'
              className='size-6 animate-spin rounded-full border-3 border-(--content-primary-default) border-t-transparent'
            />
          )}
        </div>
      )}
    </>
  );
}
