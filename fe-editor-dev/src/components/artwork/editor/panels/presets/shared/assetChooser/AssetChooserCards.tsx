'use client';

import type React from 'react';
import { useId } from 'react';
import Image from 'next/image';
import ChevronLeftIcon from '@/assets/icons/chevron-left-16.svg';
import { Focusable } from 'react-aria-components';
import PaletteStripes from '@/components/color/PaletteStripes';
import SkeletonBlock from '@/components/artwork/editor/panels/shared/SkeletonBlock';
import IconButton from '@/components/system/IconButton/IconButton';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import TooltipText from '@/components/system/TooltipText/TooltipText';
import { useDelayedHover } from '@/hooks/useDelayedHover';
import { useTextOverflow } from '@/hooks/useTextOverflow';
import {
  COLOR_SWATCH_GAP,
  COLOR_SWATCH_SIZE,
} from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import type { ChooserItemStyle } from '@/components/artwork/editor/panels/presets/shared/assetChooser/ChooserItem';

const FOLDER_ART = { width: 108, height: 96.42 };
const FOLDER_ASPECT = `${FOLDER_ART.width} / ${FOLDER_ART.height}`;
const FOLDER_FLAP = { top: 58.18, height: 39.32 };
const FOLDER_FLAP_SHAPE = { width: 108, height: 38.783, rx: 8.563, ry: 9.695 };

const FOLDER_CARD = { size: 40.47, padding: 7.24 };
const FOLDER_CARDS = [
  { centerX: 30.93, centerY: 53.95, rotation: -18 },
  { centerX: 53.55, centerY: 43.73, rotation: 4 },
  { centerX: 78.34, centerY: 45.1, rotation: 18 },
];

const FOLDER_PREVIEW_ORDER = [1, 0, 2];
const FOLDER_PALETTE_TILE = { padding: '5.4%', gap: '1.8%', radius: '8%' };
/** The text color picker's folder cards, per its design. Other choosers keep the default above. */
const FOLDER_PALETTE_TILE_REFINED = { padding: '6.9%', gap: '2.3%', radius: '1.8px' };
const FOLDER_PALETTE_CARD_RADIUS_REFINED = '3.7px';

export const ITEM_TILE_SIZE = 64;
export const ITEM_TILE_GAP = 8;

export const STRIP_METRICS: Record<
  ChooserItemStyle,
  { size: number; gap: number; perView: number }
> = {
  card: { size: ITEM_TILE_SIZE, gap: ITEM_TILE_GAP, perView: 3 },
  swatch: { size: COLOR_SWATCH_SIZE, gap: COLOR_SWATCH_GAP, perView: 5 },
};

type ItemFit = 'cover' | 'contain';

type ItemPointerHandler = React.PointerEventHandler<HTMLButtonElement>;

function LibraryFolderBack(): React.ReactElement {
  const fillId = useId();
  return (
    <svg
      viewBox={`0 0 ${FOLDER_ART.width} ${FOLDER_ART.height}`}
      className='absolute inset-0 h-full w-full overflow-visible'
      fill='none'
      role='presentation'
    >
      <defs>
        <linearGradient
          id={fillId}
          x1='7.13785'
          y1='0'
          x2='120.815'
          y2='56.9541'
          gradientUnits='userSpaceOnUse'
        >
          <stop stopColor='#E6F4FF' />
          <stop offset='1' stopColor='#91D5FF' />
        </linearGradient>
      </defs>
      <path
        transform='translate(0.065 0)'
        d='M0.000244141 11.5688C0.000244141 5.1795 4.33928 0 9.69174 0H44.4011C46.6856 0 48.8965 0.963268 50.6441 2.71994L54.9703 7.06902C56.7174 8.82563 58.9286 9.78896 61.2132 9.78896H98.1697C103.522 9.78896 107.861 14.9685 107.861 21.3578L107.861 85.9274C107.861 92.3171 103.522 97.4963 98.1694 97.4963H9.69154C4.33904 97.4963 0 92.3171 0 85.9274L0.000244141 11.5688Z'
        fill={`url(#${fillId})`}
      />
      <path
        transform='translate(-1.81 -1.77)'
        d='M46.2757 1.20638C48.7831 1.20642 51.1719 2.26578 53.0277 4.13118L57.3538 8.47981C58.9927 10.1275 61.0269 10.9954 63.0882 10.9954H100.044C105.957 10.9955 110.404 16.6365 110.404 23.1283V86.9945C110.404 93.4862 105.957 99.1273 100.044 99.1273H11.5667C5.65391 99.1273 1.20644 93.4862 1.20638 86.9945V13.3392C1.20647 6.84743 5.65392 1.20638 11.5667 1.20638H46.2757Z'
        stroke='#E6F4FF'
        strokeWidth='2.41341'
      />
    </svg>
  );
}

const FOLDER_FLAP_PATH =
  'M10.9772 2.41341H101.85C106.579 2.41341 110.413 6.75387 110.413 12.1084V31.5018C110.413 36.856 106.579 41.1965 101.85 41.1965H10.9772C6.24746 41.1965 2.41347 36.856 2.41341 31.5018V12.1084C2.41341 6.75387 6.24746 2.41341 10.9772 2.41341Z';

function LibraryFolderFlap(): React.ReactElement {
  const fillId = useId();
  const strokeId = useId();
  const box = {
    top: `${(FOLDER_FLAP.top / FOLDER_ART.height) * 100}%`,
    height: `${(FOLDER_FLAP.height / FOLDER_ART.height) * 100}%`,
  };
  const { width, height, rx, ry } = FOLDER_FLAP_SHAPE;
  return (
    <>
      <div
        className='absolute inset-x-0 backdrop-blur-[4.97px]'
        style={{
          top: box.top,
          height: `${(height / FOLDER_ART.height) * 100}%`,
          borderRadius: `${(rx / width) * 100}% / ${(ry / height) * 100}%`,
        }}
      />
      <svg
        viewBox={`0 0 ${FOLDER_ART.width} ${FOLDER_FLAP.height}`}
        className='absolute inset-x-0 w-full overflow-visible'
        style={box}
        fill='none'
        role='presentation'
      >
        <defs>
          <linearGradient
            id={fillId}
            x1='56.4136'
            y1='-7.72681'
            x2='56.4136'
            y2='69.86'
            gradientUnits='userSpaceOnUse'
          >
            <stop stopColor='#1890FF' stopOpacity='0.3' />
            <stop offset='1' stopColor='#1890FF' stopOpacity='0.5' />
          </linearGradient>
          <linearGradient
            id={strokeId}
            x1='-21.6178'
            y1='18.3099'
            x2='113.017'
            y2='-38.0847'
            gradientUnits='userSpaceOnUse'
          >
            <stop stopColor='#69C0FF' />
            <stop offset='1' stopColor='#BAE7FF' />
          </linearGradient>
        </defs>
        <g transform='translate(-2.41341 -2.41341)'>
          <path d={FOLDER_FLAP_PATH} fill={`url(#${fillId})`} fillOpacity='0.8' />
          <path
            d='M101.85 1.20638C107.382 1.2064 111.62 6.23287 111.62 12.1087V31.5023C111.62 37.3776 107.382 42.4036 101.85 42.4036H10.9769C5.44467 42.4035 1.20665 37.3775 1.20638 31.5023V12.1087C1.20638 6.23293 5.44452 1.20656 10.9769 1.20638H101.85Z'
            stroke={`url(#${strokeId})`}
            strokeOpacity='0.1'
            strokeWidth='2.41341'
          />
        </g>
      </svg>
    </>
  );
}

export function LibraryFolderArt({
  previews,
  palettes,
  previewNodes,
  refinedPalette = false,
}: {
  previews: string[];
  palettes?: string[][];
  previewNodes?: React.ReactNode[];
  refinedPalette?: boolean;
}): React.ReactElement {
  const { width, height } = FOLDER_ART;
  const pct = (value: number, total: number) => `${(value / total) * 100}%`;
  return (
    <div className='relative w-full' style={{ aspectRatio: FOLDER_ASPECT }} aria-hidden='true'>
      <LibraryFolderBack />
      {FOLDER_CARDS.map((card, index) => {
        const slot = FOLDER_PREVIEW_ORDER[index];
        const palette = palettes?.[slot];
        const src = previews[slot];
        const node = previewNodes?.[slot];
        if (!palette && !src && !node) return null;
        return (
          <div
            key={index}
            className={`absolute flex items-center justify-center overflow-hidden radius-3 ${
              palette ? 'bg-(--background-common-canvas)' : 'bg-(--background-common-surface)'
            }`}
            style={{
              left: pct(card.centerX - FOLDER_CARD.size / 2, width),
              top: pct(card.centerY - FOLDER_CARD.size / 2, height),
              width: pct(FOLDER_CARD.size, width),
              height: pct(FOLDER_CARD.size, height),
              padding: palette ? 0 : pct(FOLDER_CARD.padding, width),
              transform: `rotate(${card.rotation}deg)`,
              ...(palette && refinedPalette
                ? { borderRadius: FOLDER_PALETTE_CARD_RADIUS_REFINED }
                : {}),
            }}
          >
            {palette ? (
              <PaletteStripes
                colors={palette}
                size={refinedPalette ? FOLDER_PALETTE_TILE_REFINED : FOLDER_PALETTE_TILE}
              />
            ) : node ? (
              node
            ) : (
              <div className='relative size-full'>
                <Image
                  src={src}
                  alt=''
                  fill
                  sizes='26px'
                  draggable={false}
                  className='object-contain'
                />
              </div>
            )}
          </div>
        );
      })}
      <LibraryFolderFlap />
    </div>
  );
}

export function LibraryCard({
  name,
  previews,
  palettes,
  previewNodes,
  refinedPalette,
  count,
  ariaLabel,
  onClick,
}: {
  name: string;
  previews: string[];
  palettes?: string[][];
  previewNodes?: React.ReactNode[];
  refinedPalette?: boolean;
  /** Item count shown after the name (e.g. objects in a folder). */
  count?: number;
  ariaLabel?: string;
  onClick: () => void;
}): React.ReactElement {
  const { ref: nameRef, isOverflowing } = useTextOverflow<HTMLSpanElement>();
  const {
    isHovered: isNameHovered,
    hoverProps: nameHoverProps,
    cancel: closeNameTooltip,
  } = useDelayedHover();
  return (
    <Tooltip
      content={name}
      placement='top'
      offset={6}
      isOpen={isOverflowing && isNameHovered}
      onOpenChange={(open) => {
        if (!open) closeNameTooltip();
      }}
      triggerRef={nameRef}
    >
      <Focusable>
        <button
          type='button'
          onClick={onClick}
          aria-label={ariaLabel}
          className='flex w-full cursor-pointer flex-col gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-(--background-neutral-light)'
        >
          <LibraryFolderArt
            previews={previews}
            palettes={palettes}
            previewNodes={previewNodes}
            refinedPalette={refinedPalette}
          />
          <span className='flex w-full items-center gap-1 t12-medium text-(--content-neutral-strong)'>
            <span ref={nameRef} className='min-w-0 flex-1 truncate' {...nameHoverProps}>
              {name}
            </span>
            {count !== undefined && (
              <span className='shrink-0 text-(--content-neutral-medium)'>{count}</span>
            )}
          </span>
        </button>
      </Focusable>
    </Tooltip>
  );
}

function ItemImage({ src, fit }: { src: string; fit: ItemFit }): React.ReactElement {
  return (
    <div className='relative size-full'>
      {src ? (
        <Image
          src={src}
          alt=''
          fill
          sizes='92px'
          draggable={false}
          className={fit === 'contain' ? 'object-contain' : 'object-cover'}
        />
      ) : null}
    </div>
  );
}

function ItemHoverOverlay(): React.ReactElement {
  return (
    <span className='pointer-events-none absolute -inset-px rounded-xl bg-black/20 opacity-0 transition-opacity group-hover:opacity-100' />
  );
}

export function ItemCard({
  src,
  name,
  fit = 'cover',
  onClick,
  onPointerDown,
}: {
  src: string;
  name: string;
  fit?: ItemFit;
  onClick: () => void;
  onPointerDown?: ItemPointerHandler;
}): React.ReactElement {
  const { ref: nameRef, isOverflowing } = useTextOverflow<HTMLSpanElement>();
  const {
    isHovered: isNameHovered,
    hoverProps: nameHoverProps,
    cancel: closeNameTooltip,
  } = useDelayedHover();
  return (
    <Tooltip
      content={name}
      placement='top'
      offset={6}
      isOpen={isOverflowing && isNameHovered}
      onOpenChange={(open) => {
        if (!open) closeNameTooltip();
      }}
      triggerRef={nameRef}
    >
      <Focusable>
        <button
          type='button'
          aria-label={name}
          onClick={onClick}
          onPointerDown={onPointerDown}
          className='group flex w-full cursor-pointer flex-col items-center gap-3 text-left'
        >
          <span className='relative block h-27 w-full rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-2'>
            <ItemImage src={src} fit={fit} />
            <ItemHoverOverlay />
          </span>
          <span
            ref={nameRef}
            className='t12-medium w-full truncate text-(--content-neutral-strong)'
            {...nameHoverProps}
          >
            {name}
          </span>
        </button>
      </Focusable>
    </Tooltip>
  );
}

export function ItemTile({
  src,
  name,
  fit = 'cover',
  onClick,
  onPointerDown,
}: {
  src: string;
  name: string;
  fit?: ItemFit;
  onClick: () => void;
  onPointerDown?: ItemPointerHandler;
}): React.ReactElement {
  return (
    <Tooltip content={name} placement='top' offset={8}>
      <Focusable>
        <button
          type='button'
          aria-label={name}
          onClick={onClick}
          onPointerDown={onPointerDown}
          className='group relative block shrink-0 cursor-pointer rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-2'
          style={{ width: ITEM_TILE_SIZE, height: ITEM_TILE_SIZE }}
        >
          <ItemImage src={src} fit={fit} />
          <ItemHoverOverlay />
        </button>
      </Focusable>
    </Tooltip>
  );
}

export function BackRow({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}): React.ReactElement {
  return (
    <div className='flex items-center gap-2 pt-4 pr-4 pb-2 pl-2'>
      <IconButton
        size='24'
        icon={<ChevronLeftIcon className='size-4 text-(--content-neutral-medium)' />}
        aria-label='Back'
        onPress={onBack}
        className='rounded-lg! shrink-0'
      />
      <TooltipText
        text={title}
        offset={6}
        excludeFromTabOrder
        triggerClassName='min-w-0 flex-1'
        className='t12-semibold text-(--content-neutral-medium)'
      />
    </div>
  );
}

export function SectionTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className='flex items-center gap-2 px-4 pt-5 pb-2.5 text-(--content-neutral-medium)'>
      <span className='flex size-4 shrink-0 items-center justify-center'>{icon}</span>
      <p className='t12-semibold m-0 min-w-0 flex-1 truncate'>{children}</p>
    </div>
  );
}

export function AssetChooserSkeleton({
  variant,
  rows = 6,
  itemStyle = 'card',
}: {
  variant: 'libraries' | 'items' | 'strips' | 'swatches';
  rows?: number;
  itemStyle?: ChooserItemStyle;
}): React.ReactElement {
  if (variant === 'swatches') {
    return (
      <div className='grid grid-cols-6 px-4 py-2.5' style={{ gap: COLOR_SWATCH_GAP }}>
        {Array.from({ length: rows * 6 }).map((_, index) => (
          <SkeletonBlock
            key={index}
            className='rounded-full'
            style={{ width: COLOR_SWATCH_SIZE, height: COLOR_SWATCH_SIZE }}
          />
        ))}
      </div>
    );
  }
  if (variant === 'libraries') {
    return (
      <div className='grid grid-cols-2 gap-x-2 gap-y-4 px-2.5 py-4'>
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className='flex flex-col gap-2 p-1.5'>
            <SkeletonBlock className='w-full' style={{ aspectRatio: FOLDER_ASPECT }} />
            <SkeletonBlock className='h-3 w-20 rounded' />
          </div>
        ))}
      </div>
    );
  }
  if (variant === 'items') {
    return (
      <div className='grid grid-cols-2 gap-x-3 gap-y-5 px-4 py-2.5'>
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className='flex flex-col items-center gap-3'>
            <SkeletonBlock className='h-27 w-full rounded-xl' />
            <SkeletonBlock className='h-3 w-full rounded' />
          </div>
        ))}
      </div>
    );
  }
  const { size, gap, perView } = STRIP_METRICS[itemStyle];
  return (
    <div className='flex flex-col'>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className='flex flex-col gap-3 p-4'>
          <SkeletonBlock className='h-4 w-24 rounded' />
          <div className='flex' style={{ gap }}>
            {Array.from({ length: perView }).map((_, tile) => (
              <SkeletonBlock
                key={tile}
                className={itemStyle === 'swatch' ? 'rounded-full' : 'rounded-xl'}
                style={{ width: size, height: size }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
