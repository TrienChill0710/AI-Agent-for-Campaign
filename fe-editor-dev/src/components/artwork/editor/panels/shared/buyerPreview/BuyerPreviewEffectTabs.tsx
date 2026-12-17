'use client';

import type React from 'react';

export default function BuyerPreviewEffectTabs({
  options,
  selectedId,
  onSelect,
}: {
  options: ReadonlyArray<{ id: string; label: string }>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-3'>
      <span className='t12-medium text-(--content-neutral-medium)'>Effects</span>
      <div className='flex flex-wrap gap-3'>
        {options.map((option) => {
          const isSelected = option.id === selectedId;
          return (
            <button
              key={option.id}
              type='button'
              aria-pressed={isSelected}
              onClick={() => onSelect(option.id)}
              className={`t12-medium cursor-pointer rounded-lg border p-2 transition-colors ${
                isSelected
                  ? 'border-(--border-neutral-light) bg-(--background-neutral-light-selected) text-(--content-others-inverse)'
                  : 'border-(--border-neutral-light) text-(--content-neutral-medium) hover:border-(--border-neutral-medium-hover)'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
