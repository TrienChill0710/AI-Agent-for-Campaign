'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { LibraryCard } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import SearchNoResult from '@/components/artwork/editor/panels/presets/shared/SearchNoResult';
import type { CollectionRecord } from '@/types/library.types';
import FontListSkeleton from './FontListSkeleton';
import FontOptionRow from './FontOptionRow';
import { useHorizontalScroll } from './useHorizontalScroll';
import {
  useFontCollectionItems,
  useFontFaceFromUrl,
  useFontLibraries,
  useFontLibraryCollections,
} from './useFontLibraryData';
import type { FontPickerItem } from './useFontPickerData';

const STRIP_SCROLL_STEP = 144;

interface FontLibrariesViewProps {
  query: string;
  value: string;
  weight: number;
  onSelect: (item: FontPickerItem, weight?: number) => void;
}

function FontSample({ url, large = false }: { url: string; large?: boolean }): React.ReactElement {
  const family = useFontFaceFromUrl(url);
  return (
    <span
      style={family ? { fontFamily: `"${family}"` } : undefined}
      className={`${large ? 'text-2xl' : 'text-base'} leading-none text-(--content-neutral-strong)`}
    >
      Aa
    </span>
  );
}

function StripArrow({
  direction,
  onClick,
}: {
  direction: 'left' | 'right';
  onClick: () => void;
}): React.ReactElement {
  const isLeft = direction === 'left';
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 flex w-5 items-center ${
        isLeft ? 'left-0 justify-start bg-linear-to-r' : 'right-0 justify-end bg-linear-to-l'
      } from-(--background-common-surface) to-transparent`}
    >
      <button
        type='button'
        aria-label={isLeft ? 'Scroll left' : 'Scroll right'}
        onClick={onClick}
        className='pointer-events-auto flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) outline-none hover:bg-(--background-neutral-light)'
      >
        {isLeft ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>
    </div>
  );
}

function CollectionStrip({
  collection,
  onOpen,
}: {
  collection: CollectionRecord;
  onOpen: () => void;
}): React.ReactElement {
  const stripRef = useHorizontalScroll<HTMLDivElement>();
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const node = stripRef.current;
    if (!node) return;
    const update = () =>
      setEdges({
        start: node.scrollLeft <= 1,
        end: node.scrollLeft >= node.scrollWidth - node.clientWidth - 1,
      });
    update();
    node.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [stripRef]);

  const scrollBy = (left: number) => stripRef.current?.scrollBy({ left, behavior: 'smooth' });

  return (
    <div className='relative h-16'>
      <div
        ref={stripRef}
        className='scrollbar-none flex h-full cursor-grab gap-2 overflow-x-auto active:cursor-grabbing'
      >
        {collection.previewItems.map((media) => (
          <button
            key={media.id}
            type='button'
            aria-label={`Open ${collection.name}`}
            onClick={onOpen}
            className='flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-(--border-neutral-light) outline-none transition-colors hover:border-(--border-primary-light-hover)'
          >
            <FontSample url={media.fileUrl} large />
          </button>
        ))}
      </div>
      {edges.start ? null : (
        <StripArrow direction='left' onClick={() => scrollBy(-STRIP_SCROLL_STEP)} />
      )}
      {edges.end ? null : (
        <StripArrow direction='right' onClick={() => scrollBy(STRIP_SCROLL_STEP)} />
      )}
    </div>
  );
}

function BackRow({ label, onBack }: { label: string; onBack: () => void }): React.ReactElement {
  return (
    <div className='flex h-12 items-center gap-2 pb-2 pl-2 pr-4 pt-4'>
      <button
        type='button'
        aria-label='Back'
        onClick={onBack}
        className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) outline-none hover:bg-(--background-neutral-light)'
      >
        <ChevronLeft size={16} />
      </button>
      <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-medium)'>
        {label}
      </span>
    </div>
  );
}

function CollectionRows({
  libraryId,
  collection,
  query,
  value,
  weight,
  onSelect,
}: {
  libraryId: number;
  collection: CollectionRecord;
} & FontLibrariesViewProps): React.ReactElement {
  const { items, isLoading } = useFontCollectionItems(libraryId, collection.id);
  const q = query.trim().toLowerCase();
  const fonts = items.filter((font) => !q || font.family.toLowerCase().includes(q));

  if (isLoading) return <FontListSkeleton />;
  if (fonts.length === 0) {
    return (
      <div className='flex px-4 py-6'>
        <SearchNoResult />
      </div>
    );
  }
  return (
    <div className='flex flex-col px-2 pb-4'>
      {fonts.map((font) => (
        <FontOptionRow
          key={font.family}
          item={font}
          selected={font.family === value}
          selectedWeight={weight}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

export default function FontLibrariesView(props: FontLibrariesViewProps): React.ReactElement {
  const { query } = props;
  const { libraries, isLoading } = useFontLibraries();
  const [libraryId, setLibraryId] = useState<number | null>(null);
  const [collectionId, setCollectionId] = useState<number | null>(null);
  const { collections, isLoading: collectionsLoading } = useFontLibraryCollections(libraryId);

  const library = libraries.find((item) => item.id === libraryId);
  const collection = collections.find((item) => item.id === collectionId);
  const q = query.trim().toLowerCase();

  if (library && collection) {
    return (
      <div className='flex flex-col'>
        <BackRow
          label={`${library.name} / ${collection.name}`}
          onBack={() => setCollectionId(null)}
        />
        <CollectionRows libraryId={library.id} collection={collection} {...props} />
      </div>
    );
  }

  if (library) {
    const visible = collections.filter((item) => !q || item.name.toLowerCase().includes(q));
    return (
      <div className='flex flex-col'>
        <BackRow label={library.name} onBack={() => setLibraryId(null)} />
        {collectionsLoading ? <FontListSkeleton /> : null}
        {!collectionsLoading && visible.length === 0 ? (
          <div className='flex px-4 py-6'>
            <SearchNoResult />
          </div>
        ) : null}
        {visible.map((item) => (
          <section key={item.id} className='flex flex-col gap-3 p-4'>
            <div className='flex h-5 items-center justify-between'>
              <span className='t12-semibold text-(--content-neutral-strong)'>{item.name}</span>
              <button
                type='button'
                onClick={() => setCollectionId(item.id)}
                className='t12-medium cursor-pointer text-(--content-neutral-medium) outline-none hover:text-(--content-neutral-strong)'
              >
                View all
              </button>
            </div>
            <CollectionStrip collection={item} onOpen={() => setCollectionId(item.id)} />
          </section>
        ))}
      </div>
    );
  }

  if (isLoading) return <FontListSkeleton />;
  const visible = libraries.filter((item) => !q || item.name.toLowerCase().includes(q));
  if (visible.length === 0) {
    return (
      <div className='flex px-4 py-6'>
        <SearchNoResult />
      </div>
    );
  }
  return (
    <div className='grid grid-cols-2 gap-x-2 gap-y-4 px-2 py-4'>
      {visible.map((item) => (
        <LibraryCard
          key={item.id}
          name={item.name}
          previews={[]}
          previewNodes={(item.previewItems ?? [])
            .slice(0, 3)
            .map((media) => <FontSample key={media.id} url={media.fileUrl} />)}
          onClick={() => setLibraryId(item.id)}
        />
      ))}
    </div>
  );
}
