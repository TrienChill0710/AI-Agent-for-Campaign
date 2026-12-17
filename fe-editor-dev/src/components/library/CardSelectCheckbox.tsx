'use client';

import classNames from 'classnames';
import { Check } from 'lucide-react';

interface CardSelectCheckboxProps {
  isSelected: boolean;
  onChange: (next: boolean, isRange: boolean) => void;
  label: string;
}

export default function CardSelectCheckbox({
  isSelected,
  onChange,
  label,
}: CardSelectCheckboxProps) {
  return (
    <span className='absolute top-2 right-2 z-10 inline-flex size-4.5'>
      <input
        type='checkbox'
        checked={isSelected}
        aria-label={`Select ${label}`}
        // The card behind opens the collection — selecting must not navigate.
        onClick={(event) => event.stopPropagation()}
        onChange={(event) =>
          onChange(event.target.checked, (event.nativeEvent as MouseEvent).shiftKey === true)
        }
        className={classNames(
          'absolute inset-0 m-0 cursor-pointer appearance-none rounded-md border transition-opacity',
          isSelected
            ? 'border-(--border-primary-default) bg-(--background-primary-default)'
            : 'border-(--border-neutral-medium) bg-(--background-common-surface) opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
        )}
      />
      {isSelected && (
        <Check
          size={12}
          strokeWidth={3}
          aria-hidden
          className='pointer-events-none absolute inset-0 m-auto text-(--content-others-inverse)'
        />
      )}
    </span>
  );
}
