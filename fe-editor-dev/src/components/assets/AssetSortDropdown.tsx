'use client';

import SortDropdown, { type SortOption } from '@/components/common/SortDropdown';

interface AssetSortDropdownProps {
  options: SortOption[];
  value: string;
  onChange: (value: string) => void;
}

/**
 * The assets pill (Figma dropdown-filter/pill): 'none' is the unsorted state
 * so it reads plain "Sort by". The hairline is an inset ring, not a border,
 * because Figma draws its stroke inside the 114px box.
 */
const BUTTON = [
  'border-0! inset-ring-1 inset-ring-(--border-neutral-light)',
  'aria-expanded:inset-ring-(--border-primary-default)',
  '[&>svg:last-child]:transition-transform aria-expanded:[&>svg:last-child]:rotate-180',
].join(' ');

const ITEM = [
  'text-(--content-neutral-medium)!',
  'data-hovered:text-(--content-primary-default)!',
  'data-focus-visible:outline-none!',
  'data-focus-visible:bg-(--background-primary-subtle)!',
  'data-focus-visible:text-(--content-primary-default)!',
].join(' ');

export default function AssetSortDropdown({ options, value, onChange }: AssetSortDropdownProps) {
  return (
    <SortDropdown
      options={options}
      value={value === 'none' ? undefined : value}
      onChange={onChange}
      showChevron
      buttonClassName={BUTTON}
      popoverClassName='border-0!'
      menuClassName='w-45! min-w-45! max-w-45! gap-1!'
      itemClassName={ITEM}
    />
  );
}
