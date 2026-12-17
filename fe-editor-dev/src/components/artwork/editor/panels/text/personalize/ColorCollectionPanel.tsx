'use client';

import type React from 'react';
import { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import SearchField from '@/components/system/SearchField/SearchField';
import { useScrollFade } from '@/hooks/useScrollFade.hook';
import { ScrollFade } from '@/components/artwork/editor/panels/shared';
import {
  PERSONALIZE_COLOR_COLLECTIONS,
  type PersonalizeColorCollection,
} from '@/constants/personalizeColor.constants';

function ColorCollectionCard({
  collection,
  selected,
  onSelect,
}: {
  collection: PersonalizeColorCollection;
  selected: boolean;
  onSelect: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      onClick={onSelect}
      aria-pressed={selected}
      className='flex cursor-pointer flex-col gap-3 text-left'
    >
      <span
        className={`flex aspect-square w-full items-center justify-center rounded-xl bg-(--background-neutral-light) transition-shadow ${
          selected ? 'ring-1 ring-(--border-primary-default) ring-inset' : ''
        }`}
      >
        <span className='grid w-(--width-61-percent) grid-cols-2 gap-1'>
          {collection.colors.slice(0, 4).map((color, index) => (
            <span
              key={`${color}-${index}`}
              className='aspect-square rounded-lg'
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
      </span>
      <span className='t10-medium truncate text-(--content-neutral-medium)'>{collection.name}</span>
    </button>
  );
}

export default function ColorCollectionPanel({
  selectedId,
  onSelect,
  onClose,
}: {
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onClose: () => void;
}): React.ReactElement {
  const [query, setQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const { showFade, updateFade } = useScrollFade(scrollRef);

  const collections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PERSONALIZE_COLOR_COLLECTIONS;
    return PERSONALIZE_COLOR_COLLECTIONS.filter((collection) =>
      collection.name.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div data-panel className='flex height-461 panel-width-260 flex-col'>
      <div className='flex items-center gap-4 px-4 pt-5'>
        <p className='t12-semibold flex-1 truncate text-(--content-neutral-medium)'>Text color</p>
        <IconButton
          size='24'
          icon={<X size={16} className='text-(--content-neutral-medium)' />}
          onPress={onClose}
          aria-label='Close'
          className='rounded-lg!'
        />
      </div>

      <div className='px-4 pb-2.5 pt-3'>
        <SearchField
          aria-label='Search collection'
          value={query}
          onChange={setQuery}
          placeholder='Search collection'
          className='h-9'
        />
      </div>

      <div className='relative min-h-0 flex-1'>
        <div
          ref={scrollRef}
          onScroll={updateFade}
          className='h-full overflow-y-auto rounded-b-xl pb-4 pl-4 pr-4 pt-2.5'
        >
          {collections.length === 0 ? (
            <p className='t12-medium py-8 text-center text-(--content-neutral-medium)'>
              No results
            </p>
          ) : (
            <div className='grid grid-cols-2 gap-x-3 gap-y-5'>
              {collections.map((collection) => (
                <ColorCollectionCard
                  key={collection.id}
                  collection={collection}
                  selected={collection.id === selectedId}
                  onSelect={() => onSelect(collection.id)}
                />
              ))}
            </div>
          )}
        </div>
        <ScrollFade visible={showFade} />
      </div>
    </div>
  );
}
