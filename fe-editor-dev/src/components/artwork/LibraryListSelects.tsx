'use client';

import { ArrowUpAZ } from 'lucide-react';
import Select, { SelectItem } from '@/components/system/Select/Select';
import type { SortKey } from '@/types/artwork.types';

/**
 * The "Sort by" and "Type:" selects shared by the artwork listing toolbar and
 * the editor's Manage object toolbar.
 */

const VALUE_TEXT = 't12-medium text-(--content-neutral-medium)';
const MUTED = 'text-(--content-neutral-medium)';

interface SelectOption<K extends string> {
  key: K;
  label: string;
}

interface LibrarySortSelectProps {
  value: SortKey;
  options: ReadonlyArray<SelectOption<SortKey>>;
  onChange: (value: SortKey) => void;
  'aria-label': string;
  className: string;
  /** Short value shown as "Sort by: A-Z"; without it the trigger always reads "Sort by". */
  valueLabels?: Partial<Record<SortKey, string>>;
}

export function LibrarySortSelect({
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  className,
  valueLabels,
}: LibrarySortSelectProps) {
  const valueLabel = valueLabels?.[value];
  return (
    <Select
      className={className}
      aria-label={ariaLabel}
      placeholder='Sort by'
      startContent={<ArrowUpAZ size={16} />}
      triggerClassName='min-w-0 w-auto gap-2'
      startContentClassName={MUTED}
      valueClassName={`flex-initial ${MUTED}`}
      placeholderClassName={VALUE_TEXT}
      chevronClassName={MUTED}
      renderValue={() => (
        <span className={VALUE_TEXT}>{valueLabel ? `Sort by: ${valueLabel}` : 'Sort by'}</span>
      )}
      selectedKey={value === 'none' ? null : value}
      onSelectionChange={(key) => onChange((key as SortKey | null) ?? 'none')}
    >
      {options.map((option) => (
        <SelectItem key={option.key} id={option.key}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );
}

interface LibraryTypeFilterSelectProps<K extends string> {
  value: K;
  options: ReadonlyArray<SelectOption<K>>;
  onChange: (value: K) => void;
  'aria-label': string;
  className: string;
}

export function LibraryTypeFilterSelect<K extends string>({
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  className,
}: LibraryTypeFilterSelectProps<K>) {
  return (
    <Select
      className={className}
      aria-label={ariaLabel}
      triggerClassName='min-w-0 w-auto gap-2'
      valueClassName={`flex-initial ${MUTED}`}
      chevronClassName={MUTED}
      renderValue={() => (
        <span className={`flex items-center gap-0.5 whitespace-nowrap ${VALUE_TEXT}`}>
          <span>Type:</span>
          <span className='overflow-hidden text-ellipsis'>
            {options.find((option) => option.key === value)?.label}
          </span>
        </span>
      )}
      selectedKey={value}
      onSelectionChange={(key) => onChange(key as K)}
    >
      {options.map((option) => (
        <SelectItem key={option.key} id={option.key}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );
}
