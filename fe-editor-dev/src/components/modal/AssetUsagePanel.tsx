'use client';

import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

export interface AssetUsageItem {
  id: string | number;
  name: string;
  thumbnail?: string;
  /** Where the item opens; the badge only appears when there is somewhere to go. */
  href?: string;
}

interface AssetUsagePanelProps {
  /** Reads as "This library has been used in" — the count follows it. */
  lead: string;
  items: AssetUsageItem[];
  /** Total, which can exceed the previews shown. */
  total?: number;
  /** Pluralised noun for the count, e.g. "campaigns". */
  unit: string;
}

/**
 * Lists where an asset is already in use, shown above the confirmation text so
 * the consequence of deleting is visible before the button is pressed.
 * Collapsible, since the list can be long.
 */
export default function AssetUsagePanel({ lead, items, total, unit }: AssetUsagePanelProps) {
  const [isOpen, setIsOpen] = useState(true);
  const count = total ?? items.length;

  if (count === 0) return null;

  return (
    <div className='overflow-hidden rounded-xl bg-(--background-neutral-light)'>
      <button
        type='button'
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className='flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3'
      >
        <span className='t14-regular text-(--content-neutral-medium)'>
          {lead}{' '}
          <span className='t14-semibold text-(--content-primary-default)'>
            {count} {unit}
          </span>
        </span>
        {isOpen ? (
          <ChevronUp size={16} className='shrink-0 text-(--content-neutral-medium)' />
        ) : (
          <ChevronDown size={16} className='shrink-0 text-(--content-neutral-medium)' />
        )}
      </button>

      {isOpen && (
        <div className='grid grid-cols-4 gap-3 px-4 pt-3 pb-4'>
          {items.map((item) => (
            <div key={item.id} className='group/item flex flex-col gap-2'>
              <div className='relative aspect-square overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-canvas) transition-colors group-hover/item:border-(--border-primary-light)'>
                {item.thumbnail && (
                  <Image src={item.thumbnail} alt='' fill sizes='100px' className='object-cover' />
                )}

                {/* Only offered when the item has somewhere to open. */}
                {item.href && (
                  <Link
                    href={item.href}
                    target='_blank'
                    aria-label={`Open ${item.name}`}
                    onClick={(e) => e.stopPropagation()}
                    className='invisible absolute top-2 right-2 flex size-6 items-center justify-center rounded-lg bg-(--background-primary-subtle) text-(--content-primary-default) group-hover/item:visible'
                  >
                    <ExternalLink size={16} />
                  </Link>
                )}
              </div>

              <p className='truncate t12-regular text-(--content-neutral-medium)'>{item.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
