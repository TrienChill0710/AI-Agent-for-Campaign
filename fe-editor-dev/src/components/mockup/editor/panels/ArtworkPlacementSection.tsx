'use client';

import { Menu } from 'lucide-react';
import type React from 'react';
import type { Key } from 'react-aria-components';
import Select, { SelectItem } from '@/components/system/Select/Select';
import type { ArtworkFillMode, ArtworkPlacement } from '@makeit-pod/core/shared/geometry/fit';

interface ArtworkPlacementSectionProps {
  position?: ArtworkPlacement;
  fillMode?: ArtworkFillMode;
  onPositionChange?: (position: ArtworkPlacement) => void;
  onFillModeChange?: (mode: ArtworkFillMode) => void;
}

const positions: ArtworkPlacement[] = [
  'top-left',
  'top-center',
  'top-right',
  'center-left',
  'center',
  'center-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

const fillModeOptions = [
  { value: 'fill', label: 'Fill' },
  { value: 'fit', label: 'Fit' },
];

export const ArtworkPlacementSection: React.FC<ArtworkPlacementSectionProps> = ({
  position = 'center',
  fillMode = 'fill',
  onPositionChange,
  onFillModeChange,
}) => {
  const handlePositionClick = (pos: ArtworkPlacement) => {
    onPositionChange?.(pos);
  };

  const handleFillModeChange = (key: Key | null) => {
    if (key) onFillModeChange?.(key as ArtworkFillMode);
  };

  return (
    <div className='flex flex-col gap-4'>
      {/* Title + subtitle */}
      <div className='flex flex-col gap-2'>
        <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>
          Artwork placement
        </p>
        <p className='t-legacy-10 font-normal text-(--content-neutral-medium)'>
          Test with artwork to see how it works
        </p>
      </div>

      {/* 3x3 Grid */}
      <div className='bg-(--background-common-canvas) border border-(--border-neutral-light) rounded-xl p-2.75'>
        <div className='flex flex-col gap-3'>
          {[0, 1, 2].map((row) => (
            <div key={row} className='flex'>
              {[0, 1, 2].map((col) => {
                const pos = positions[row * 3 + col];
                const isActive = position === pos;
                return (
                  <button
                    type='button'
                    key={pos}
                    onClick={() => handlePositionClick(pos)}
                    className='flex-1 h-7 flex items-center justify-center cursor-pointer p-2 transition-colors'
                  >
                    {isActive ? (
                      <Menu size={20} className='text-(--content-primary-default)' />
                    ) : (
                      <span className='w-2 h-2 rounded-full bg-(--content-neutral-light)' />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Artwork fill dropdown */}
      <div className='flex flex-col gap-2'>
        <p className='text-xs font-medium text-(--content-neutral-medium)'>Artwork fill</p>
        <Select
          triggerClassName='h-9!'
          aria-label='Artwork fill mode'
          selectedKey={fillMode}
          onSelectionChange={handleFillModeChange}
          className='w-full!'
        >
          {fillModeOptions.map((opt) => (
            <SelectItem key={opt.value} id={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </Select>
      </div>
    </div>
  );
};
