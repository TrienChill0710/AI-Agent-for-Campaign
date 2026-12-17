'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import BoxEmpty from '@/assets/images/common/box-empty.svg';
import CollectionPreview from '@/components/library/collection/CollectionPreview';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import Dialog from '@/components/system/Dialog/Dialog';
import SearchField from '@/components/system/SearchField/SearchField';

export interface SyncCampaign {
  id: number | string;
  name: string;
  imageUrl?: string;
}

export interface SyncGroup {
  id: number | string;
  name: string;
  previews?: string[];
  campaigns: SyncCampaign[];
}

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: SyncGroup[];
  isSyncing?: boolean;
  onSync?: (campaignIds: (number | string)[]) => void;
}

export default function SyncModal({ isOpen, onClose, groups, isSyncing, onSync }: SyncModalProps) {
  const [search, setSearch] = useState('');
  const [excludedIds, setExcludedIds] = useState<(number | string)[]>([]);

  const visibleGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return groups;
    return groups
      .map((group) => ({
        ...group,
        campaigns: group.campaigns.filter((campaign) =>
          campaign.name.toLowerCase().includes(query),
        ),
      }))
      .filter((group) => group.campaigns.length > 0);
  }, [groups, search]);

  const allIds = useMemo(
    () => groups.flatMap((group) => group.campaigns.map((campaign) => campaign.id)),
    [groups],
  );
  const isChecked = (id: number | string) => !excludedIds.includes(id);
  const selectedIds = allIds.filter(isChecked);

  const toggleOne = (id: number | string, next: boolean) =>
    setExcludedIds((current) =>
      next ? current.filter((excluded) => excluded !== id) : [...current, id],
    );

  const toggleAll = (next: boolean) => setExcludedIds(next ? [] : allIds);

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={551}
      modalClassName='rounded-3xl!'
    >
      <Dialog.Content aria-label='Sync collections across campaign'>
        <div className='flex flex-col gap-2 pt-5'>
          <div className='flex h-7 items-center justify-between gap-2.5 px-6'>
            <p className='t20-semibold text-(--content-neutral-strong)'>
              Sync collections across campaign
            </p>
            <button
              type='button'
              onClick={onClose}
              aria-label='Close'
              className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
            >
              <svg width='14' height='14' viewBox='0 0 14 14' aria-hidden fill='none'>
                <path
                  d='M1 1L13 13M13 1L1 13'
                  stroke='currentColor'
                  strokeWidth='1.5'
                  strokeLinecap='round'
                />
              </svg>
            </button>
          </div>

          <div className='flex items-center justify-between gap-4 px-7 pt-4 pb-5'>
            <Checkbox
              isSelected={allIds.length > 0 && selectedIds.length === allIds.length}
              isIndeterminate={selectedIds.length > 0 && selectedIds.length < allIds.length}
              onChange={toggleAll}
              isDisabled={allIds.length === 0}
              className='gap-4! whitespace-nowrap t12-medium! text-(--content-neutral-strong)!'
            >
              Select all campaign
            </Checkbox>

            <SearchField
              placeholder='Search campaign...'
              value={search}
              onChange={setSearch}
              className='w-63! shrink-0'
            />
          </div>
        </div>

        {/* Each group is its own section, so its header sticks only until the group ends and the
            next header, flush below it, pushes it off. The last group fills the scroller, so
            scrolling to the end lands its header at the top instead of half under the one before. */}
        <div
          className='flex max-h-90 min-h-0 snap-y snap-proximity flex-col overflow-y-auto px-2'
          onScroll={(event) => fadePushedHeaders(event.currentTarget)}
        >
          {visibleGroups.length === 0 ? (
            <div className='flex flex-col items-center gap-2 py-10'>
              <BoxEmpty className='h-18 w-18 shrink-0' />
              <p className='t14-medium text-(--content-neutral-strong)'>Nothing to sync</p>
            </div>
          ) : (
            visibleGroups.map((group, index) => (
              <section
                key={group.id}
                className={`flex shrink-0 snap-start flex-col ${
                  visibleGroups.length > 1 && index === visibleGroups.length - 1 ? 'min-h-90' : ''
                }`}
              >
                <div
                  data-sync-header
                  className='sticky top-0 z-10 flex h-18 shrink-0 items-center gap-2.5 rounded-[10px] bg-(--background-neutral-light) px-4'
                >
                  <div className='relative h-18 w-20 shrink-0'>
                    <CollectionPreview images={group.previews ?? []} />
                  </div>
                  <p className='min-w-0 flex-1 truncate t14-semibold text-(--content-neutral-strong)'>
                    {group.name}
                  </p>
                </div>

                <div className='flex flex-col gap-4 px-5 pt-4 pb-6'>
                  {group.campaigns.map((campaign) => (
                    <div key={campaign.id} className='flex h-16 items-center gap-4'>
                      <Checkbox
                        isSelected={isChecked(campaign.id)}
                        onChange={(next) => toggleOne(campaign.id, next)}
                        aria-label={`Sync to ${campaign.name}`}
                      />
                      <div className='relative size-16 shrink-0 overflow-hidden rounded-lg border border-(--border-neutral-light) bg-(--background-common-canvas)'>
                        {campaign.imageUrl && (
                          <Image
                            src={campaign.imageUrl}
                            alt=''
                            fill
                            sizes='64px'
                            unoptimized
                            className='object-cover'
                          />
                        )}
                      </div>
                      <p className='min-w-0 flex-1 truncate t14-medium text-(--content-neutral-strong)'>
                        {campaign.name}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        <div className='flex justify-end border-t border-(--border-neutral-light) px-6 py-5'>
          <Button
            variant='fill'
            color='primary'
            size='medium'
            onPress={() => onSync?.(selectedIds)}
            isDisabled={selectedIds.length === 0 || isSyncing}
            className='w-30!'
          >
            {isSyncing ? 'Syncing...' : 'Sync'}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

/**
 * A header being pushed off the top fades its contents with how much of it is already gone;
 * its grey box stays solid, so nothing scrolled under it shows through.
 */
function fadePushedHeaders(scroller: HTMLElement) {
  const top = scroller.getBoundingClientRect().top;
  for (const header of scroller.querySelectorAll<HTMLElement>('[data-sync-header]')) {
    const offset = header.getBoundingClientRect().top - top;
    const opacity = offset < 0 ? String(Math.max(0, 1 + offset / header.offsetHeight)) : '';
    for (const part of header.children) (part as HTMLElement).style.opacity = opacity;
  }
}
