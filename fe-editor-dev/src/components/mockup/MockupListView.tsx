'use client';

import { ArrowUp } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import SortDropdown from '@/components/common/SortDropdown';
import CreateMockupModal from '@/components/modal/CreateMockupModal';
import Button from '@/components/system/Button/Button';
import SearchField from '@/components/system/SearchField/SearchField';
import { useMockupInfiniteList, type MockupListSort } from '@/hooks/mockup/useMockupInfiniteList';
import { useColumnFlip } from '@/hooks/useColumnFlip';
import { useMockupGridSettledWidth } from '@/hooks/mockup/useMockupGridSettledWidth';
import { Order } from '@/lib/api/types.gen';
import MockupCard from './MockupCard';

const SORT_OPTIONS = [
  { key: 'recently_updated', label: 'Newest edited' },
  { key: 'recently_created', label: 'Oldest edited' },
  { key: 'name_asc', label: 'Alphabetical (A - Z)' },
  { key: 'name_desc', label: 'Alphabetical (Z - A)' },
];

const SORT_MAP: Record<string, MockupListSort | undefined> = {
  name_asc: { orderBy: 'name', orderDirection: Order.ASC },
  name_desc: { orderBy: 'name', orderDirection: Order.DESC },
  recently_created: { orderBy: 'updatedAt', orderDirection: Order.ASC },
  recently_updated: { orderBy: 'updatedAt', orderDirection: Order.DESC },
};

export default function MockupListView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [sortBy, setSortBy] = useState('recently_updated');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  useColumnFlip(grid, { resize: true });
  useMockupGridSettledWidth(grid);

  const { mockups, pageCount, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useMockupInfiniteList({
      search: submittedQuery,
      sort: SORT_MAP[sortBy],
    });

  const showBackToTop = pageCount > 2;

  return (
    <div className='flex flex-col gap-5 h-full'>
      <div className='flex flex-col gap-6 shrink-0'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-4 flex-1'>
            <SearchField
              size='small'
              placeholder='Search mockups...'
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={(value) => setSubmittedQuery(value)}
              onClear={() => {
                setSearchQuery('');
                setSubmittedQuery('');
              }}
              className='max-w-82'
            />
            <SortDropdown
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={setSortBy}
              menuClassName='max-w-45! min-w-45! gap-1!'
              itemClassName='text-(--content-neutral-medium)!'
            />
          </div>

          <div className='flex items-center gap-2'>
            <Button
              variant='fill'
              color='neutral'
              size='small'
              className='h-9! px-4! [&>span:last-child]:t14-bold!'
              onPress={() => setShowCreateModal(true)}
            >
              New mockup
            </Button>
          </div>
        </div>
      </div>

      <div className='flex-1 min-h-0 relative -mx-4'>
        <InfiniteScroll
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
          isLoading={isLoading}
          scrollRef={scrollRef}
          className='overflow-x-hidden px-4 pt-4'
        >
          {mockups.length > 0 ? (
            <div ref={setGrid} className='mockup-grid gap-6 pb-6'>
              {mockups.map((mockup, index) => (
                <MockupCard
                  key={mockup.id}
                  id={String(mockup.id)}
                  name={mockup.name}
                  thumbnails={mockup.thumbnail ? [mockup.thumbnail] : []}
                  updatedAt={mockup.updatedAt}
                  priority={index < 4}
                />
              ))}
            </div>
          ) : !isLoading ? (
            <div className='flex flex-col items-center justify-center h-full gap-4 py-16'>
              <Image src='/images/mockup/no-result.png' alt='No results' width={200} height={200} />
              <p className='text-sm text-(--content-neutral-medium)'>No results</p>
            </div>
          ) : null}
        </InfiniteScroll>

        {showBackToTop && (
          <button
            type='button'
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className='fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-(--background-common-surface) border border-(--border-neutral-light) shadow-md text-sm font-medium text-(--content-neutral-strong) hover:bg-(--background-neutral-light) transition-colors cursor-pointer z-10'
          >
            <ArrowUp size={16} />
            Back to top
          </button>
        )}
      </div>

      <CreateMockupModal open={showCreateModal} onClose={() => setShowCreateModal(false)} />
    </div>
  );
}
