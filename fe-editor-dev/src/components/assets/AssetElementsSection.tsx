'use client';

import { Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';

export interface AssetElement {
  id: number | string;
  name: string;
  thumbnail?: string;
  /** Drawn instead of an image for elements that are not pictures — a text layer, say. */
  icon?: ReactNode;
}

/** 39 = three 44px rows plus their two 12px gaps; past that the list scrolls (US-13K). */
const MAX_HEIGHT = 'max-h-39';

const SKELETON_ROWS = [0, 1, 2];

function ElementRow({ name, thumbnail, icon }: AssetElement) {
  return (
    <>
      <span className='relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface)'>
        {thumbnail ? (
          <span className='absolute inset-1.75'>
            <Image src={thumbnail} alt='' fill sizes='44px' className='object-contain' />
          </span>
        ) : (
          (icon ?? <ImageIcon size={24} className='text-(--content-neutral-medium)' />)
        )}
      </span>
      <span className='min-w-0 flex-1 truncate t12-regular text-(--content-neutral-medium)'>
        {name}
      </span>
    </>
  );
}

interface AssetElementsSectionProps {
  elements: AssetElement[];
  isLoading?: boolean;
  /** Clicking a row scrolls its card into view and highlights it (EC-K03). */
  onSelect?: (id: AssetElement['id']) => void;
}

export default function AssetElementsSection({
  elements,
  isLoading = false,
  onSelect,
}: AssetElementsSectionProps) {
  return (
    <div className='border-b border-(--border-neutral-light) px-5 pb-4'>
      <span className='block t12-semibold leading-4 text-(--content-neutral-strong)'>Elements</span>
      {isLoading ? (
        <div className='mt-3 flex flex-col gap-3' aria-busy='true'>
          {SKELETON_ROWS.map((row) => (
            <div key={row} className='flex animate-pulse items-center gap-2.5'>
              <span className='size-11 shrink-0 rounded-lg bg-(--background-neutral-light)' />
              <span className='h-3 flex-1 rounded bg-(--background-neutral-light)' />
            </div>
          ))}
        </div>
      ) : elements.length === 0 ? (
        <p className='mt-3 t12-regular text-(--content-neutral-light)'>No elements</p>
      ) : (
        <div className={`mt-3 flex flex-col gap-3 overflow-y-auto ${MAX_HEIGHT}`}>
          {elements.map((element) =>
            onSelect ? (
              <button
                key={element.id}
                type='button'
                onClick={() => onSelect(element.id)}
                aria-label={`Show ${element.name}`}
                className='flex w-full cursor-pointer items-center gap-2.5 rounded-lg text-left outline-none focus-visible:outline-2 focus-visible:outline-(--border-primary-default)'
              >
                <ElementRow {...element} />
              </button>
            ) : (
              <div key={element.id} className='flex items-center gap-2.5'>
                <ElementRow {...element} />
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
