'use client';

import type React from 'react';
import { Focusable } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import { hexToRgba } from '@/lib/editor/color';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

export const COLOR_SWATCH_SIZE = 32;
export const COLOR_SWATCH_GAP = 7;

export const colorCss = ({ hex, alpha }: ArtworkColor): string => {
  const { r, g, b, a } = hexToRgba(hex, alpha ?? 100);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

export const isSameColor = (a: ArtworkColor | undefined, b: ArtworkColor): boolean =>
  !!a && a.hex.toLowerCase() === b.hex.toLowerCase();

export function ColorSwatchDot({
  color,
  size,
}: {
  color: ArtworkColor;
  size: number;
}): React.ReactElement {
  return (
    <span
      className='block shrink-0 rounded-full'
      style={{
        width: size,
        height: size,
        backgroundColor: colorCss(color),
        boxShadow: 'inset 0 0 0 1px var(--color-black-alpha-100)',
      }}
    />
  );
}

export function ColorSwatch({
  color,
  label,
  selected,
  onClick,
}: {
  color: ArtworkColor;
  label: string;
  selected?: boolean;
  onClick: () => void;
}): React.ReactElement {
  return (
    <Tooltip content={label} placement='top' offset={8}>
      <Focusable>
        <button
          type='button'
          aria-label={label}
          aria-pressed={selected || undefined}
          onClick={onClick}
          className='group flex shrink-0 cursor-pointer items-center justify-center rounded-full'
          style={{ width: COLOR_SWATCH_SIZE, height: COLOR_SWATCH_SIZE }}
        >
          <span
            className={`block size-full rounded-full border transition-[border-width,border-color] ${
              selected
                ? 'border-2 border-(--color-black-alpha-500)'
                : 'border-(--color-black-alpha-100) group-hover:border-2 group-hover:border-(--color-black-alpha-500)'
            }`}
            style={{ backgroundColor: colorCss(color) }}
          />
        </button>
      </Focusable>
    </Tooltip>
  );
}

export function ColorSwatchGrid({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      className={['grid grid-cols-6', className].filter(Boolean).join(' ')}
      style={{ gap: COLOR_SWATCH_GAP }}
    >
      {children}
    </div>
  );
}
