'use client';

import { BookType, History, Upload, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import IconButton from '@/components/system/IconButton/IconButton';
import SearchField from '@/components/system/SearchField/SearchField';
import Button from '@/components/system/Button/Button';
import { useRecentFontsStore } from '@/stores/artwork/recentFontsStore';
import FontLibrariesView from './FontLibrariesView';
import FontListSkeleton from './FontListSkeleton';
import FontOptionRow from './FontOptionRow';
import SearchNoResult from '@/components/artwork/editor/panels/presets/shared/SearchNoResult';
import FontSection from './FontSection';
import { useHorizontalScroll } from './useHorizontalScroll';
import {
  type FontPickerCategory,
  type FontPickerItem,
  useFontPickerData,
} from './useFontPickerData';

type PickerTab = 'fonts' | 'libraries';

const CATEGORY_CHIPS: Array<{ value: FontPickerCategory; label: string; fontFamily?: string }> = [
  { value: 'serif', label: 'Serif', fontFamily: 'Georgia, "Times New Roman", serif' },
  { value: 'sans-serif', label: 'Sans Serif' },
  { value: 'handwriting', label: 'Hand written', fontFamily: '"Brush Script MT", cursive' },
  { value: 'display', label: 'Decorative', fontFamily: 'fantasy' },
];

interface FontPickerPanelProps {
  open: boolean;
  value: string;
  weight: number;
  mixed: boolean;
  isUploading: boolean;
  onSelect: (item: FontPickerItem, weight?: number) => void;
  onDelete: (item: FontPickerItem) => void;
  onUpload: () => void;
  onClose: () => void;
}

function EmptyGroupHint({ text }: { text: string }): React.ReactElement {
  return <p className='t12-regular px-2 text-(--content-neutral-light)'>{text}</p>;
}

const tabClass = (selected: boolean) =>
  `t12-medium relative flex h-7.5 cursor-pointer items-center px-0.5 outline-none transition-colors ${
    selected ? 't12-semibold text-(--content-neutral-strong)' : 'text-(--content-neutral-medium)'
  }`;

export default function FontPickerPanel({
  open,
  value,
  weight,
  mixed,
  isUploading,
  onSelect,
  onDelete,
  onUpload,
  onClose,
}: FontPickerPanelProps): React.ReactElement {
  const [tab, setTab] = useState<PickerTab>('fonts');
  const [category, setCategory] = useState<FontPickerCategory>('all');
  const [libraryQuery, setLibraryQuery] = useState('');
  const { query, setQuery, items, allItems, hasMore, sentinelRef } = useFontPickerData({
    open,
    category,
  });
  const chipsRef = useHorizontalScroll<HTMLDivElement>();
  const recentFamilies = useRecentFontsStore((state) => state.families);
  const hydrateRecent = useRecentFontsStore((state) => state.hydrate);

  useEffect(() => {
    hydrateRecent();
  }, [hydrateRecent]);

  const recentItems = useMemo(
    () =>
      recentFamilies
        .map((family) => allItems.find((item) => item.family === family))
        .filter((item): item is FontPickerItem => item !== undefined),
    [recentFamilies, allItems],
  );
  const uploadedItems = useMemo(() => allItems.filter((item) => item.uploaded), [allItems]);

  const isFiltering = query.trim() !== '' || category !== 'all';
  const noResult = allItems.length === 0;

  const renderRow = (item: FontPickerItem, scope: string) => (
    <FontOptionRow
      key={`${scope}-${item.family}`}
      item={item}
      selected={!mixed && item.family === value}
      selectedWeight={weight}
      onSelect={onSelect}
      onDelete={onDelete}
    />
  );

  return (
    <section
      aria-label='Fonts'
      style={{ height: 'calc(100vh - 98px)' }}
      className='flex w-65 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)'
    >
      <div className='flex h-12.5 shrink-0 items-start justify-between border-b border-(--border-neutral-light) px-4 pt-5'>
        <div role='tablist' aria-label='Font source' className='flex items-center gap-3'>
          <button
            type='button'
            role='tab'
            aria-selected={tab === 'fonts'}
            onClick={() => setTab('fonts')}
            className={tabClass(tab === 'fonts')}
          >
            Fonts
            {tab === 'fonts' ? (
              <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-(--content-neutral-strong)' />
            ) : null}
          </button>
          <button
            type='button'
            role='tab'
            aria-selected={tab === 'libraries'}
            onClick={() => setTab('libraries')}
            className={tabClass(tab === 'libraries')}
          >
            Libraries
            {tab === 'libraries' ? (
              <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-(--content-neutral-strong)' />
            ) : null}
          </button>
        </div>
        <IconButton
          size='24'
          icon={<X className='text-(--content-neutral-medium)' />}
          aria-label='Close font picker'
          onPress={onClose}
          className='rounded-lg!'
        />
      </div>

      <div className='flex shrink-0 flex-col gap-4 border-b border-(--border-neutral-light) px-4 py-5'>
        {tab === 'fonts' ? (
          <>
            <SearchField
              aria-label='Search font'
              placeholder='Search all fonts...'
              value={query}
              onChange={setQuery}
              size='small'
            />
            <div
              ref={chipsRef}
              className='-mx-4 scrollbar-none flex cursor-grab gap-2 overflow-x-auto px-4 active:cursor-grabbing'
            >
              {CATEGORY_CHIPS.map((chip) => {
                const active = category === chip.value;
                return (
                  <button
                    key={chip.value}
                    type='button'
                    aria-pressed={active}
                    style={chip.fontFamily ? { fontFamily: chip.fontFamily } : undefined}
                    onClick={() => setCategory(active ? 'all' : chip.value)}
                    className={`t12-regular h-8 shrink-0 cursor-pointer rounded-lg border px-3 outline-none transition-colors ${
                      active
                        ? 'border-(--border-primary-light-selected) bg-(--background-primary-subtle) text-(--content-primary-default)'
                        : 'border-(--border-neutral-light) text-(--content-neutral-medium) hover:border-(--border-primary-light-hover)'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <SearchField
            aria-label='Search libraries'
            placeholder='Search all libraries...'
            value={libraryQuery}
            onChange={setLibraryQuery}
            size='small'
          />
        )}
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto'>
        {tab === 'libraries' ? (
          <FontLibrariesView
            query={libraryQuery}
            value={mixed ? '' : value}
            weight={weight}
            onSelect={onSelect}
          />
        ) : isUploading ? (
          <FontListSkeleton />
        ) : noResult ? (
          <div className='flex px-4 py-6'>
            <SearchNoResult />
          </div>
        ) : (
          <>
            {isFiltering && recentItems.length === 0 ? null : (
              <FontSection title='Recently used' icon={<History size={16} />}>
                {recentItems.length > 0 ? (
                  recentItems.map((item) => renderRow(item, 'recent'))
                ) : (
                  <EmptyGroupHint text='No recently used fonts' />
                )}
              </FontSection>
            )}
            {isFiltering && uploadedItems.length === 0 ? null : (
              <FontSection title='Uploaded fonts' icon={<Upload size={16} />}>
                {uploadedItems.length > 0 ? (
                  uploadedItems.map((item) => renderRow(item, 'uploaded'))
                ) : (
                  <EmptyGroupHint text='No uploaded fonts yet' />
                )}
              </FontSection>
            )}
            {isFiltering && items.length === 0 ? null : (
              <FontSection title='All fonts' icon={<BookType size={16} />}>
                {items.map((item) => renderRow(item, 'all'))}
                {hasMore ? <div ref={sentinelRef} className='h-4 w-full shrink-0' /> : null}
              </FontSection>
            )}
          </>
        )}
      </div>

      {tab === 'fonts' ? (
        <div className='shrink-0 border-t border-(--border-neutral-light) px-4 pb-3.75 pt-4'>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            icon='left'
            iconElement={<Upload size={16} />}
            isDisabled={isUploading}
            onPress={onUpload}
            className='w-full justify-center'
            wrapperClassName='flex w-full'
          >
            Upload font
          </Button>
        </div>
      ) : null}
    </section>
  );
}
