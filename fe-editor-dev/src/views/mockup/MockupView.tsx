'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import DefinitionVideo from '@/components/DefinitionVideo';
import MockupListView from '@/components/mockup/MockupListView';
import CreateMockupModal from '@/components/modal/CreateMockupModal';
import { mockupControllerFindAllInfiniteOptions } from '@/lib/api/@tanstack/react-query.gen';
import { Order } from '@/lib/api/types.gen';
import { useSessionStore } from '@/stores/zustand';

// Shared default query params — MockupListView uses the same defaults so the
// empty-state check reuses the same cache entry instead of issuing a second
// unbounded fetch.
const DEFAULT_LIST_QUERY = {
  limit: 20,
  search: undefined,
  orderBy: 'updatedAt',
  orderDirection: Order.DESC,
};

export default function MockupView() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const session = useSessionStore((s) => s.session);
  const userName = session?.first_name || session?.email || 'there';

  const { data, isLoading } = useInfiniteQuery({
    ...mockupControllerFindAllInfiniteOptions({
      query: DEFAULT_LIST_QUERY,
    }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const p = (lastPage as any)?.pagination;
      if (!p) return undefined;
      return p.currentPage < p.totalPages ? p.currentPage + 1 : undefined;
    },
  });

  if (isLoading) {
    return (
      <div className='flex items-center justify-center min-h-screen bg-(--background-common-canvas)'>
        <div className='w-8 h-8 border-4 border-(--border-neutral-medium) border-t-transparent rounded-full animate-spin' />
      </div>
    );
  }

  const mockupCount = (data?.pages ?? []).flatMap((page) => (page as any)?.data?.data ?? []).length;

  if (mockupCount > 0) {
    return (
      <div className='p-6 pt-4 h-full'>
        <MockupListView />
      </div>
    );
  }

  return (
    <div className='flex items-center justify-center min-h-screen bg-(--background-common-canvas)'>
      <DefinitionVideo
        title={`Welcome ${userName} to Mockup`}
        subtitle='Mockup is where you set up your product preview and test how your artwork looks on real products before publishing.'
        videoUrl='/images/video.png'
        labelBtn='Create your first mockup'
        onClick={() => setIsModalOpen(true)}
      />

      <CreateMockupModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
