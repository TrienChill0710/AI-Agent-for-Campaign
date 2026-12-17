'use client';

import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import IconButton from '@/components/system/IconButton/IconButton';
import { getWeightLabel } from '@/constants/artwork.constants';
import { showTitleWhenTruncated } from '@/utils/truncatedTitle.util';
import type { FontPickerItem } from './useFontPickerData';
import { useFontPreview } from './useFontPreview';

interface FontOptionRowProps {
  item: FontPickerItem;
  selected: boolean;
  selectedWeight: number;
  onSelect: (item: FontPickerItem, weight?: number) => void;
  onDelete?: (item: FontPickerItem) => void;
}

export default function FontOptionRow({
  item,
  selected,
  selectedWeight,
  onSelect,
  onDelete,
}: FontOptionRowProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  const { ref, previewStyle } = useFontPreview<HTMLDivElement>(item);
  const canExpand = item.weights.length > 1;

  return (
    <div ref={ref} className='flex flex-col'>
      <div
        className={`group flex h-10 w-full items-center gap-2 rounded-xl p-2 transition-colors ${
          selected && !expanded
            ? 'bg-(--background-neutral-medium)'
            : 'hover:bg-(--background-neutral-light)'
        }`}
      >
        <button
          type='button'
          aria-label={expanded ? `Hide ${item.family} weights` : `Show ${item.family} weights`}
          aria-expanded={expanded}
          disabled={!canExpand}
          onClick={() => setExpanded((prev) => !prev)}
          className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) outline-none transition-colors hover:text-(--content-neutral-strong) disabled:cursor-default disabled:opacity-40'
        >
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
        <button
          type='button'
          onClick={() => onSelect(item)}
          className='flex min-w-0 flex-1 cursor-pointer items-center text-left text-(--content-neutral-medium) outline-none'
          style={previewStyle}
        >
          <span className='truncate text-2xl' onMouseEnter={showTitleWhenTruncated}>
            {item.family}
          </span>
        </button>
        {item.uploaded && onDelete ? (
          <IconButton
            size='24'
            icon={<Trash2 />}
            aria-label={`Delete ${item.family}`}
            className='rounded-lg! shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100'
            onPress={() => onDelete(item)}
          />
        ) : null}
      </div>
      {expanded
        ? item.weights.map((weight) => (
            <button
              key={weight}
              type='button'
              onClick={() => onSelect(item, weight)}
              className={`flex h-8 w-full cursor-pointer items-center rounded-xl px-14 text-left outline-none transition-colors ${
                selected && weight === selectedWeight
                  ? 'bg-(--background-neutral-medium) text-(--content-neutral-strong)'
                  : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
              }`}
              style={{ ...previewStyle, fontWeight: weight }}
            >
              <span className='truncate text-base'>{getWeightLabel(weight)}</span>
            </button>
          ))
        : null}
    </div>
  );
}
