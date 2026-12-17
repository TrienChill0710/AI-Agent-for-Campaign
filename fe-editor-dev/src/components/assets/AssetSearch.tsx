'use client';

import CollectionFolder from '@/components/assets/CollectionFolder';
import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import Image from 'next/image';
import { type FocusEvent, type ReactNode, useEffect, useState } from 'react';
import PaletteStripes, { PALETTE_SEARCH_ROW } from '@/components/color/PaletteStripes';
import { type SearchDensity, useSearchDensity } from '@/components/assets/AssetPageFrame';
import FolderArtwork from '@/components/library/FolderArtwork';
import SearchField from '@/components/system/SearchField/SearchField';
import { DEBOUNCE_SEARCH_MS } from '@/constants/common.constant';

export interface AssetSearchResult {
  key: string;
  name: string;
  detail?: string;
  thumbnail: ReactNode;
  onSelect?: () => void;
}

export interface AssetSearchGroup {
  title: string;
  results: AssetSearchResult[];
}

const SEARCH_TILE_RADIUS = '1.282px';
const SEARCH_THUMBNAIL_SIZE = 56;
const COLLECTION_FOLDER_WIDTH = 225;

export function FolderThumbnail({
  previews = [],
  tiles,
  fit,
}: {
  previews?: string[];
  tiles?: ReactNode[];
  fit?: 'contain' | 'cover';
}) {
  return (
    <div className='flex size-14 shrink-0 items-center'>
      {/* 511/455 is Figma's 204.4 × 182 folder, in whole numbers. */}
      <div className='relative aspect-511/455 w-full'>
        <FolderArtwork
          previews={previews}
          tiles={tiles}
          fit={fit}
          tileRadius={SEARCH_TILE_RADIUS}
        />
      </div>
    </div>
  );
}

export function CollectionThumbnail({
  previews = [],
  fit,
}: {
  previews?: string[];
  fit?: 'contain' | 'cover';
}) {
  return (
    <div className='flex size-14 shrink-0 items-center'>
      <div className='relative aspect-401/359 w-full'>
        <div
          className='absolute top-0 left-0 aspect-401/359 origin-top-left'
          style={{
            width: COLLECTION_FOLDER_WIDTH,
            transform: `scale(${SEARCH_THUMBNAIL_SIZE / COLLECTION_FOLDER_WIDTH})`,
          }}
        >
          <CollectionFolder images={previews} thumbnail={previews[0]} fit={fit} />
        </div>
      </div>
    </div>
  );
}

export function ItemThumbnail({
  image,
  fit = 'contain',
}: {
  image?: string;
  fit?: 'contain' | 'cover';
}) {
  const isCover = fit === 'cover';

  return (
    <div className='relative size-14 shrink-0 overflow-hidden rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface)'>
      {isFontUrl(image) ? (
        <FontSample url={image} scale={0.5} />
      ) : (
        image && (
          <div className={isCover ? 'absolute inset-0' : 'absolute inset-2.5'}>
            <Image
              src={image}
              alt=''
              fill
              sizes='56px'
              className={isCover ? 'object-cover' : 'object-contain'}
            />
          </div>
        )
      )}
    </div>
  );
}

export function PaletteThumbnail({ colors }: { colors: string[] }) {
  return (
    <div className='relative size-14 shrink-0 rounded-lg border border-(--border-neutral-light) bg-(--background-common-canvas)'>
      <PaletteStripes colors={colors} size={PALETTE_SEARCH_ROW} />
    </div>
  );
}

interface ResultRowProps {
  result: AssetSearchResult;
  onSelect: () => void;
}

function ResultRow({ result, onSelect }: ResultRowProps) {
  return (
    <button
      type='button'
      // Keep focus in the field, or the dropdown closes before the click lands.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onSelect}
      className='-mx-1.5 -my-2.5 flex cursor-pointer items-center gap-4 rounded-xl px-1.5 py-2.5 text-left transition-colors hover:bg-(--background-neutral-light) focus-visible:bg-(--background-neutral-light) focus-visible:outline-none'
    >
      {result.thumbnail}
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <p className='truncate t14-medium text-(--content-neutral-strong)'>{result.name}</p>
        {result.detail && (
          <p className='truncate t12-regular text-(--content-neutral-medium)'>{result.detail}</p>
        )}
      </div>
    </button>
  );
}

const DROPDOWN =
  'absolute top-full left-0 z-50 mt-1 w-(--width-search-dropdown) rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-4 shadow-(--effect-elevation-bottom-100)';

/** "Search collection, clipart..." becomes "Search collection..." then "Search...". */
const shorten = (placeholder: string | undefined, density: SearchDensity) => {
  if (density === 'full' || !placeholder) return placeholder;
  if (density === 'short') return 'Search...';
  const [lead] = placeholder.split(',');
  return lead === placeholder ? placeholder : `${lead}...`;
};

interface AssetSearchProps {
  placeholder?: string;
  className?: string;
  /** Results for the query last passed to `onQueryChange`. Empty groups are hidden. */
  groups: AssetSearchGroup[];
  /** True while those results are still on their way. */
  isLoading?: boolean;
  isError?: boolean;
  /** Receives the trimmed query once typing pauses. */
  onQueryChange: (query: string) => void;
  onSubmit?: (query: string) => void;
}

/** Search field whose dropdown lists results grouped by kind, e.g. libraries then collections. */
export default function AssetSearch({
  placeholder,
  className = '',
  groups,
  isLoading = false,
  isError = false,
  onQueryChange,
  onSubmit,
}: AssetSearchProps) {
  const density = useSearchDensity();
  const [value, setValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [reportedQuery, setReportedQuery] = useState('');
  const query = value.trim();

  useEffect(() => {
    const timer = setTimeout(() => {
      // Both updates land in one render, so `groups` never lags behind `reportedQuery`.
      setReportedQuery(query);
      onQueryChange(query);
    }, DEBOUNCE_SEARCH_MS);
    return () => clearTimeout(timer);
  }, [query, onQueryChange]);

  const visibleGroups = groups.filter((group) => group.results.length > 0);
  const isSettling = query !== reportedQuery || isLoading;

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
  };

  return (
    <div
      className={`relative z-50 ${className}`}
      onFocus={() => setIsOpen(true)}
      onBlur={handleBlur}
    >
      <SearchField
        size='small'
        className='**:[[role=group]]:px-2.75!'
        placeholder={shorten(placeholder, density)}
        value={value}
        onChange={(next) => {
          setValue(next);
          if (!next.trim()) onSubmit?.('');
          // The field keeps focus after a pick, so typing again has to reopen the list.
          setIsOpen(true);
        }}
        onSubmit={() => {
          if (!query || !onSubmit) return;
          setIsOpen(false);
          onSubmit(query);
        }}
      />

      {isOpen && query && (
        <div
          className={
            visibleGroups.length > 0
              ? `${DROPDOWN} max-h-(--height-search-dropdown-max) overflow-y-auto`
              : `${DROPDOWN} flex h-40 items-center justify-center`
          }
        >
          {visibleGroups.length > 0 ? (
            <div className='flex flex-col gap-8'>
              {visibleGroups.map((group) => (
                <section key={group.title} className='flex flex-col gap-4'>
                  <h3 className='t12-semibold text-(--content-neutral-medium)'>{group.title}</h3>
                  {group.results.map((result) => (
                    <ResultRow
                      key={result.key}
                      result={result}
                      onSelect={() => {
                        result.onSelect?.();
                        setIsOpen(false);
                      }}
                    />
                  ))}
                </section>
              ))}
            </div>
          ) : isSettling ? (
            <div
              role='status'
              aria-label='Searching'
              className='size-5 animate-spin rounded-full border-2 border-(--content-primary-default) border-t-transparent'
            />
          ) : (
            <p className='t12-semibold text-(--content-neutral-medium)'>
              {isError ? 'Search failed. Please try again.' : 'No results found'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
