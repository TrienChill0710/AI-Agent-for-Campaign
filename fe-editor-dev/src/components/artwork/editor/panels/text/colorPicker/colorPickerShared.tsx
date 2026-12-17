'use client';

import type React from 'react';
import {
  ColorSwatch,
  colorCss,
  isSameColor,
} from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

const TONAL_COLUMNS = 8;
const TONAL_SWATCH = 24;

export type ViewAllKind = 'recent' | 'solid';

export function hexSwatches(
  colors: { hex: string }[],
  selected: ArtworkColor | undefined,
  onPick: (color: ArtworkColor) => void,
): React.ReactElement[] {
  return colors.map((item) => {
    const value = { hex: item.hex, alpha: 100 };
    return (
      <ColorSwatch
        key={item.hex}
        color={value}
        label={item.hex}
        selected={isSameColor(selected, value)}
        onClick={() => onPick(value)}
      />
    );
  });
}

export function CompactSwatchGrid({
  colors,
  selected,
  onPick,
}: {
  colors: { hex: string }[];
  selected: ArtworkColor | undefined;
  onPick: (color: ArtworkColor) => void;
}): React.ReactElement {
  return (
    <div
      className='grid justify-between gap-y-3 px-4 py-5'
      style={{ gridTemplateColumns: `repeat(${TONAL_COLUMNS}, ${TONAL_SWATCH}px)` }}
    >
      {colors.map((item) => {
        const value = { hex: item.hex, alpha: 100 };
        const active = isSameColor(selected, value);
        return (
          <button
            key={item.hex}
            type='button'
            aria-label={item.hex}
            aria-pressed={active}
            onClick={() => onPick(value)}
            className={`size-6 cursor-pointer rounded-full border outline-none transition-[border-width] hover:border-2 hover:border-(--color-black-alpha-500) ${
              active
                ? 'border-2 border-(--color-black-alpha-500)'
                : 'border-(--color-black-alpha-100)'
            }`}
            style={{ backgroundColor: colorCss(value) }}
          />
        );
      })}
    </div>
  );
}
