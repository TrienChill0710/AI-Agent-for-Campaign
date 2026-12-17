'use client';

import { Plus } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import ArtworkEmptyState from '@/components/artwork/listing/ArtworkEmptyState';
import ArtworkToolbar from '@/components/artwork/listing/ArtworkToolbar';
import CampaignWelcome from '@/components/campaign/CampaignWelcome';
import Button from '@/components/system/Button/Button';
import { CAMPAIGN_SORT_OPTIONS } from '@/constants/campaign.constants';
import { useCampaignListingState } from '@/hooks/campaign/listing/useCampaignListingState';
import { useScrollFade } from '@/hooks/useScrollFade.hook';
import CampaignListSkeleton from './CampaignListSkeleton';
import CampaignPagination from './CampaignPagination';
import CampaignTableRow from './CampaignTableRow';

interface CampaignListingProps {
  onCreate: () => void;
}

const HEADER_CELL =
  'whitespace-nowrap px-3 py-4 text-left t12-semibold text-(--content-neutral-medium)';

function CampaignTable({ children }: { children: ReactNode }) {
  return (
    <div className='min-w-226 overflow-clip rounded-2xl border border-(--border-neutral-light) bg-(--background-common-inverse)'>
      <table className='w-full table-fixed border-collapse'>
        <colgroup>
          <col className='w-16' />
          <col className='w-60 @6xl:w-100' />
          <col />
          <col />
          <col />
          <col className='w-18' />
        </colgroup>
        <thead>
          <tr className='h-12 bg-(--background-common-canvas)'>
            <th className={HEADER_CELL} aria-label='Thumbnail' />
            <th className={HEADER_CELL}>Campaign</th>
            <th className={HEADER_CELL}>Status</th>
            <th className={HEADER_CELL}>Upsell</th>
            <th className={HEADER_CELL}>Last modified</th>
            <th className={HEADER_CELL} aria-label='Actions' />
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

type ListingState = ReturnType<typeof useCampaignListingState>;

function CampaignListingContent({
  list,
  row,
  pagination,
}: Pick<ListingState, 'list' | 'row' | 'pagination'>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { showFade, updateFade } = useScrollFade(scrollRef);

  return (
    <>
      <div
        ref={scrollRef}
        className='@container min-h-0 flex-1 overflow-auto'
        onScroll={updateFade}
      >
        <div className='min-w-fit px-6 pb-20'>
          {list.isError && list.campaigns.length === 0 ? (
            <div className='flex items-center justify-center px-6 py-16 text-center t14-regular text-(--content-neutral-medium)'>
              Failed to load campaigns.
            </div>
          ) : !list.isSearching && list.isSearchEmpty ? (
            <ArtworkEmptyState variant='search' />
          ) : (
            <CampaignTable>
              {list.isSearching ? (
                <CampaignListSkeleton />
              ) : (
                list.campaigns.map((campaign) => (
                  <CampaignTableRow
                    key={campaign.id}
                    campaign={campaign}
                    isRenaming={row.renamingId === String(campaign.id)}
                    isRenameSubmitting={row.isRenameSubmitting}
                    onAction={row.onAction}
                    onRenameSave={row.onRenameSave}
                    onRenameCancel={row.onRenameCancel}
                  />
                ))
              )}
            </CampaignTable>
          )}
        </div>
      </div>

      {list.campaigns.length > 0 && (
        <CampaignPagination
          showGradient={showFade}
          rangeLabel={pagination.rangeLabel}
          canGoPrevious={pagination.canGoPrevious}
          canGoNext={pagination.canGoNext}
          onPrevious={pagination.goPrevious}
          onNext={pagination.goNext}
        />
      )}
    </>
  );
}

export default function CampaignListing({ onCreate }: CampaignListingProps) {
  const { list, filters, row, pagination } = useCampaignListingState();

  if (list.isLoading) {
    return (
      <div className='flex h-full flex-col bg-(--background-common-surface)'>
        <div
          className='flex animate-pulse items-center justify-between gap-4 px-6 pb-3'
          aria-hidden='true'
        >
          <div className='flex items-center gap-4'>
            <div className='h-10 w-82 rounded-xl bg-(--background-neutral-medium)' />
            <div className='h-10 w-28 rounded-xl bg-(--background-neutral-medium)' />
          </div>
          <div className='h-9 w-18 rounded-lg bg-(--background-neutral-medium)' />
        </div>
        <div
          className='min-h-0 flex-1 overflow-hidden'
          role='status'
          aria-label='Loading campaigns'
        >
          <div className='min-w-fit px-6'>
            <CampaignTable>
              <CampaignListSkeleton />
            </CampaignTable>
          </div>
        </div>
      </div>
    );
  }

  if (list.hasCampaigns === false) {
    return <CampaignWelcome onCreate={onCreate} />;
  }

  return (
    <div className='relative flex h-full flex-col bg-(--background-common-surface)'>
      <div className='flex items-center justify-between gap-4 px-6 pb-6'>
        <div className='min-w-0 flex-1'>
          <ArtworkToolbar
            searchText={filters.searchText}
            sortBy={filters.sortBy}
            itemNoun='campaigns'
            searchPlaceholder='Search campaign name...'
            sortOptions={CAMPAIGN_SORT_OPTIONS}
            onSearchChange={filters.setSearchText}
            onSearchSubmit={filters.submitSearch}
            onSearchClear={filters.clearSearch}
            onSortChange={filters.setSortBy}
          />
        </div>
        <Button
          variant='fill'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<Plus size={16} />}
          className='h-9!'
          onPress={onCreate}
        >
          Add
        </Button>
      </div>

      <CampaignListingContent list={list} row={row} pagination={pagination} />
    </div>
  );
}
