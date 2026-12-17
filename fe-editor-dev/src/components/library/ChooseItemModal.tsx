'use client';

import { X } from 'lucide-react';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import AssetSortDropdown from '@/components/assets/AssetSortDropdown';
import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import Dialog from '@/components/system/Dialog/Dialog';
import SearchField from '@/components/system/SearchField/SearchField';
import { ASSET_DEFAULT_SORT, assetCollectionSortOptions } from '@/constants/assets.constant';
import { type PickerSource, useCollectionPickerItems } from '@/hooks/assets/useFirstItemThumbnail';

export interface ThumbnailPickerItem {
  id: number;
  name: string;
  imageUrl?: string;
  /** The media behind `imageUrl`, kept as a thumbnail's uncropped source. */
  mediaId?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface ChooseItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** "clipart", "vector", "pattern": names the title and the search placeholder. */
  noun: string;
  /** The items of the collection being edited (spec Frame 5). */
  items?: ThumbnailPickerItem[];
  /** Where to read them from when they are not at hand, as for a collection's own thumbnail. */
  source?: PickerSource;
  collectionName?: string;
  onSelect: (item: ThumbnailPickerItem) => void;
}

const DIALOG_WIDTH = 1000;

const byCreated = (a: ThumbnailPickerItem, b: ThumbnailPickerItem) =>
  (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
const byUpdated = (a: ThumbnailPickerItem, b: ThumbnailPickerItem) =>
  (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');

/** "Select {noun} as a thumbnail": the picker behind the thumbnail editor's Choose button. */
export default function ChooseItemModal({
  isOpen,
  onClose,
  noun,
  items: givenItems,
  source,
  collectionName,
  onSelect,
}: ChooseItemModalProps) {
  const loaded = useCollectionPickerItems(givenItems ? undefined : source);
  const items = givenItems ?? loaded.items;
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(ASSET_DEFAULT_SORT);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = query
      ? items.filter((item) => item.name.toLowerCase().includes(query))
      : [...items];
    if (sort === 'name_asc') matches.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'name_desc') matches.sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'recently_created') matches.sort(byCreated);
    if (sort === 'recently_updated') matches.sort(byUpdated);
    return matches;
  }, [items, search, sort]);

  const title = `Select ${noun} as a thumbnail`;

  return (
    <Dialog.Root isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={DIALOG_WIDTH}>
      <Dialog.Content aria-label={title}>
        <div
          className='contents'
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <div className='flex h-24 items-center gap-6 py-5 pr-2 pl-6'>
            <div className='flex min-w-0 flex-1 items-center gap-6'>
              <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <h2 className='truncate t24-semibold text-(--content-neutral-strong)'>{title}</h2>
                {collectionName && (
                  <p className='truncate t14-regular text-(--content-neutral-medium)'>
                    Collection: {collectionName}
                  </p>
                )}
              </div>
              <div className='flex shrink-0 items-center gap-4'>
                <SearchField
                  size='small'
                  value={search}
                  onChange={setSearch}
                  placeholder={`Search ${noun}...`}
                  className='w-60!'
                />
                <AssetSortDropdown
                  options={assetCollectionSortOptions}
                  value={sort}
                  onChange={setSort}
                />
              </div>
            </div>
            <button
              type='button'
              onClick={onClose}
              aria-label='Close'
              className='flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--content-neutral-strong) hover:bg-(--background-neutral-light)'
            >
              <X size={24} />
            </button>
          </div>

          <div className='h-148.5 overflow-y-auto px-5 pt-1'>
            {loaded.isLoading ? (
              <div className='flex justify-center py-12'>
                <div
                  role='status'
                  aria-label='Loading'
                  className='size-6 animate-spin rounded-full border-2 border-(--content-primary-default) border-t-transparent'
                />
              </div>
            ) : items.length === 0 ? (
              <p className='py-12 text-center t14-regular text-(--content-neutral-medium)'>
                No {noun} yet
              </p>
            ) : shown.length === 0 ? (
              <p className='py-12 text-center t14-regular text-(--content-neutral-medium)'>
                No results found
              </p>
            ) : (
              <div className='grid grid-cols-5 gap-x-5'>
                {shown.map((item) => (
                  <button
                    key={item.id}
                    type='button'
                    onClick={() => onSelect(item)}
                    className='flex cursor-pointer flex-col gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-(--background-neutral-light)'
                  >
                    <div className='relative aspect-square w-full rounded-2xl bg-(--background-neutral-light) p-4 inset-ring-1 inset-ring-(--border-neutral-light)'>
                      {isFontUrl(item.imageUrl) ? (
                        <div className='relative h-full w-full'>
                          <FontSample url={item.imageUrl} scale={0.5} />
                        </div>
                      ) : (
                        item.imageUrl && (
                          <div className='relative h-full w-full'>
                            <Image
                              src={item.imageUrl}
                              alt=''
                              fill
                              sizes='150px'
                              className='object-contain'
                            />
                          </div>
                        )
                      )}
                    </div>
                    <span className='flex h-10 items-center'>
                      <span className='block truncate t14-medium text-(--content-neutral-strong)'>
                        {item.name}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
