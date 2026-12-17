'use client';

import type React from 'react';
import { useState } from 'react';
import {
  ColorSwatch,
  ColorSwatchGrid,
  isSameColor,
} from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import CustomColorPicker from '@/components/artwork/editor/panels/presets/color/CustomColorPicker';
import {
  ALL_SOLID_COLORS,
  DEFAULT_SOLID_COLORS,
  type SolidColor,
} from '@/components/artwork/editor/panels/presets/color/solidColors';
import { BackRow } from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

export default function SolidColorPicker({
  color,
  selectedColor,
  onChange,
}: {
  color: ArtworkColor;
  selectedColor: ArtworkColor | undefined;
  onChange: (color: ArtworkColor) => void;
}): React.ReactElement {
  const [showAllSolid, setShowAllSolid] = useState(false);

  const renderSwatches = (colors: SolidColor[], className: string) => (
    <ColorSwatchGrid className={className}>
      {colors.map((solid) => {
        const value = { hex: solid.hex, alpha: 100 };
        return (
          <ColorSwatch
            key={solid.hex}
            color={value}
            label={solid.hex}
            selected={isSameColor(selectedColor, value)}
            onClick={() => onChange(value)}
          />
        );
      })}
    </ColorSwatchGrid>
  );

  if (showAllSolid) {
    return (
      <>
        <BackRow title='Solid colors' onBack={() => setShowAllSolid(false)} />
        {renderSwatches(ALL_SOLID_COLORS, 'px-4 py-2.5')}
      </>
    );
  }

  return (
    <>
      <div className='border-b border-(--border-neutral-light) px-4 py-5'>
        <CustomColorPicker color={color} onChange={onChange} />
      </div>
      <div className='flex flex-col gap-4 px-4 py-5'>
        <div className='flex items-center justify-between'>
          <p className='t12-medium m-0 text-(--content-neutral-strong)'>Solid colors</p>
          <button
            type='button'
            onClick={() => setShowAllSolid(true)}
            className='t10-medium cursor-pointer text-(--content-primary-default)'
          >
            View all
          </button>
        </div>
        {renderSwatches(DEFAULT_SOLID_COLORS, '')}
      </div>
    </>
  );
}
