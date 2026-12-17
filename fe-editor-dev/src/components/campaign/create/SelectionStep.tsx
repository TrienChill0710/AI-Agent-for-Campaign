'use client';

import { ArrowUpAZ } from 'lucide-react';
import { Fragment, useEffect } from 'react';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import SearchField from '@/components/system/SearchField/SearchField';
import Select, { SelectItem } from '@/components/system/Select/Select';
import Text from '@/components/system/Text/Text';
import { toast } from '@/components/system/Toast/Toast';
import { SORT_OPTIONS } from '@/constants/artwork.constants';
import type { SelectionItem } from '@/types/campaign.types';
import CampaignEmptyState from '../CampaignEmptyState';
import CampaignGridSkeleton, { CampaignSkeletonCards } from '../shared/CampaignGridSkeleton';
import SelectionCard from './SelectionCard';
import UploadMockupCard from './UploadMockupCard';

export interface SelectionSortOption {
  key: string;
  label: string;
}

interface SelectionStepProps {
  title: string;
  description: string;
  searchPlaceholder: string;
  items: SelectionItem[];
  selectedIds?: Set<string>;
  onToggle?: (item: SelectionItem) => void;
  searchValue: string;
  activeSearch: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  emptyIcon: ComponentType<SVGProps<SVGSVGElement>>;
  emptyLabel: string;
  emptyActionLabel: string;
  onEmptyAction?: () => void;
  noResultIcon: ComponentType<SVGProps<SVGSVGElement>>;
  onUpload?: (files: File[]) => void;
  leadingCell?: ReactNode;
  renderItem?: (item: SelectionItem) => ReactNode;
  isUploadDisabled?: boolean;
  overlay?: ReactNode;
  sortOptions?: ReadonlyArray<SelectionSortOption>;
  sortBy?: string | null;
  onSortChange?: (key: string | null) => void;
  isLoading?: boolean;
  isError?: boolean;
  errorLabel?: string;
  loadingLabel?: string;
  onRetry?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  fetchNextPage?: () => void;
}

const noop = () => {};
const NO_SELECTION = new Set<string>();
const SKELETON_COUNT = 10;

export default function SelectionStep({
  title,
  description,
  searchPlaceholder,
  items,
  selectedIds = NO_SELECTION,
  onToggle = noop,
  searchValue,
  activeSearch,
  onSearchChange,
  onSearchSubmit,
  emptyIcon,
  emptyLabel,
  emptyActionLabel,
  onEmptyAction,
  noResultIcon,
  onUpload,
  leadingCell,
  renderItem,
  isUploadDisabled = false,
  overlay,
  sortOptions = SORT_OPTIONS,
  sortBy = null,
  onSortChange,
  isLoading = false,
  isError = false,
  errorLabel = 'Something went wrong. Please try again.',
  loadingLabel = 'Loading',
  onRetry,
  hasNextPage = false,
  isFetchingNextPage = false,
  fetchNextPage,
}: SelectionStepProps) {
  const isSearching = activeSearch.length > 0;
  const isEmpty = !isLoading && !isError && items.length === 0 && !isSearching;
  const isNoResult = !isLoading && !isError && items.length === 0 && isSearching;
  const sortLabel = sortOptions.find((option) => option.key === sortBy)?.label;

  useEffect(() => {
    if (!isError) return;
    toast.danger(errorLabel, undefined, onRetry ? { label: 'Retry', onClick: onRetry } : undefined);
  }, [errorLabel, isError, onRetry]);

  return (
    <>
      <div className='flex w-full shrink-0 flex-col items-center justify-center gap-8 px-4 pb-6'>
        <div className='flex w-full flex-col items-center gap-3 text-center'>
          <Text as='h2' size='24' weight='semibold' color='foreground'>
            {title}
          </Text>
          <Text size='14' weight='regular' color='muted'>
            {description}
          </Text>
        </div>
        {!isEmpty && (
          <div className='flex flex-col md:flex-row w-full items-center justify-center gap-3'>
            <div className='w-full md:w-100 max-w-full'>
              <SearchField
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={onSearchChange}
                onSubmit={onSearchSubmit}
                className='h-9!'
              />
            </div>
            <Select
              className='min-w-28.5! w-full! md:w-auto! h-9'
              aria-label='Sort'
              placeholder='Sort by'
              startContent={<ArrowUpAZ size={16} />}
              triggerClassName='min-w-0 w-auto gap-2'
              startContentClassName='text-(--content-neutral-medium)'
              valueClassName='flex-initial text-(--content-neutral-medium)'
              placeholderClassName='t12-medium text-(--content-neutral-medium)'
              chevronClassName='text-(--content-neutral-medium)'
              renderValue={() => (
                <span className='t12-medium text-(--content-neutral-medium)'>
                  {sortLabel ? `Sort by: ${sortLabel}` : 'Sort by'}
                </span>
              )}
              selectedKey={sortBy}
              onSelectionChange={(key) => onSortChange?.(key == null ? null : String(key))}
            >
              {sortOptions.map((option) => (
                <SelectItem key={option.key} id={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className='relative flex min-h-0 shrink-0 grow basis-0 flex-col px-4 py-6 md:px-18'>
        {isLoading && !leadingCell ? (
          <CampaignGridSkeleton label={loadingLabel} />
        ) : isError ? (
          <CampaignEmptyState
            Icon={noResultIcon}
            label={errorLabel}
            actionLabel={onRetry ? 'Retry' : undefined}
            onAction={onRetry}
          />
        ) : isEmpty ? (
          <CampaignEmptyState
            Icon={emptyIcon}
            label={emptyLabel}
            actionLabel={emptyActionLabel}
            onAction={onEmptyAction}
          />
        ) : (
          <InfiniteScroll
            className='-mx-4 w-auto! overflow-y-auto! px-4 md:-mx-18 md:px-18'
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage ?? noop}
          >
            <div className='grid w-full grid-cols-2 gap-4 md:grid-cols-3 md:gap-12 lg:grid-cols-4 xl:grid-cols-5'>
              {!isNoResult &&
                (leadingCell ??
                  (onUpload && (
                    <UploadMockupCard onUpload={onUpload} isDisabled={isUploadDisabled} />
                  )))}
              {isLoading ? <CampaignSkeletonCards count={SKELETON_COUNT - 1} /> : null}
              {items.map((item) => (
                <Fragment key={item.id}>
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <SelectionCard
                      item={item}
                      isSelected={selectedIds.has(item.id)}
                      onToggle={onToggle}
                    />
                  )}
                </Fragment>
              ))}
            </div>
            {isLoading ? (
              <p role='status' className='sr-only'>
                {loadingLabel}
              </p>
            ) : null}
            {isNoResult && <CampaignEmptyState Icon={noResultIcon} label='No result found' />}
          </InfiniteScroll>
        )}
        {overlay}
      </div>
    </>
  );
}
