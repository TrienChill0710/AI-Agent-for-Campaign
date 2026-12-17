'use client';

import { type ReactNode, type RefObject, useEffect, useRef } from 'react';

export interface LoadMoreSentinelProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  /** Shown while the next page loads; the default loader when left out, nothing when `null`. */
  loadingComponent?: ReactNode;
  className?: string;
  threshold?: number;
}

interface InfiniteScrollProps extends LoadMoreSentinelProps {
  children: ReactNode;
  isLoading?: boolean;
  className?: string;
  sentinelClassName?: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
}

const defaultLoader = (
  <div className='flex items-center justify-center py-4'>
    <div className='animate-spin w-6 h-6 border-3 border-(--content-primary-default) border-t-transparent rounded-full' />
  </div>
);

export function LoadMoreSentinel({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  loadingComponent,
  className = 'h-10',
  threshold = 0.1,
}: LoadMoreSentinelProps) {
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, threshold]);

  return (
    <>
      <div ref={loadMoreRef} className={className} />
      {isFetchingNextPage && (loadingComponent === undefined ? defaultLoader : loadingComponent)}
    </>
  );
}

export default function InfiniteScroll({
  children,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  isLoading = false,
  loadingComponent,
  className = '',
  sentinelClassName = 'h-10',
  threshold = 0.1,
  scrollRef,
}: InfiniteScrollProps) {
  if (isLoading) {
    return (
      <div className='flex items-center justify-center py-12'>
        <div className='animate-spin w-8 h-8 border-4 border-(--content-primary-default) border-t-transparent rounded-full' />
      </div>
    );
  }

  return (
    <div ref={scrollRef} className={`w-full h-full overflow-y-scroll ${className}`}>
      {children}
      <LoadMoreSentinel
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        loadingComponent={loadingComponent}
        className={sentinelClassName}
        threshold={threshold}
      />
    </div>
  );
}
