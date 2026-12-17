'use client';

import type React from 'react';
import NextImage from 'next/image';

const DESIGN_WIDTH = 288;
const DESIGN_HEIGHT = 162;
const POPOVER_CONTENT_WIDTH = 278;
const SCALE = POPOVER_CONTENT_WIDTH / DESIGN_WIDTH;

export const illustrationLabel: React.CSSProperties = {
  fontSize: 10.5,
  lineHeight: '14px',
  fontWeight: 500,
  textAlign: 'center',
};

export function IllustrationFrame({
  borderRadius,
  children,
}: {
  borderRadius: number;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div style={{ width: '100%', height: DESIGN_HEIGHT * SCALE }}>
      <div
        className='relative overflow-hidden bg-(--background-neutral-light)'
        style={{
          width: DESIGN_WIDTH,
          height: DESIGN_HEIGHT,
          borderRadius,
          transform: `scale(${SCALE})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}

const PLACEHOLDER_ASSET_BASE = '/images/image-layer/onboarding';

export function UploadPlaceholderCard({
  label,
  labelStyle = illustrationLabel,
}: {
  label: string;
  labelStyle?: React.CSSProperties;
}): React.ReactElement {
  return (
    <div
      className='absolute bg-(--background-common-surface)'
      style={{ left: 84, top: 24, width: 112, height: 112, borderRadius: 16 }}
    >
      <div
        className='flex flex-col items-center justify-center overflow-hidden'
        style={{
          position: 'absolute',
          left: 7,
          top: 7,
          width: 97,
          height: 97,
          padding: 10.5,
          gap: 10.5,
          borderRadius: 10.5,
          border: '1.313px dashed var(--background-primary-subtle-selected)',
        }}
      >
        <NextImage
          src={`${PLACEHOLDER_ASSET_BASE}/ph-image-up.svg`}
          alt=''
          width={21}
          height={21}
          unoptimized
        />
        <div className='flex w-full flex-col' style={{ gap: 1.75 }}>
          <p className='text-(--content-primary-default)' style={labelStyle}>
            {label}
          </p>
          <p className='text-(--content-neutral-light)' style={labelStyle}>
            0/1
          </p>
        </div>
      </div>
    </div>
  );
}

export function PlaceholderCursor(): React.ReactElement {
  return (
    <NextImage
      src={`${PLACEHOLDER_ASSET_BASE}/ph-cursor.svg`}
      alt=''
      width={17.61}
      height={17.61}
      unoptimized
      style={{ position: 'absolute', left: 204, top: 131, transform: 'rotate(-89.46deg)' }}
    />
  );
}

const OPTION_CARD = { top: 90, size: 40 };
const OPTION_CARD_LEFTS = [142, 189, 236];

export function OptionPickerPanel({
  options,
  checkbox,
}: {
  options: [React.ReactNode, React.ReactNode, React.ReactNode];
  checkbox: React.ReactNode;
}): React.ReactElement {
  return (
    <>
      <div
        className='absolute bg-(--background-common-surface)'
        style={{
          left: 130,
          top: 47,
          width: 224,
          height: 98,
          borderRadius: 11,
          border: '1.5px solid var(--background-primary-default)',
        }}
      />
      <p
        className='absolute whitespace-nowrap text-(--content-primary-default)'
        style={{ ...illustrationLabel, left: 174.5, top: 61, transform: 'translateX(-50%)' }}
      >
        Select option
      </p>

      <div
        className='absolute'
        style={{
          left: OPTION_CARD_LEFTS[0],
          top: OPTION_CARD.top,
          width: OPTION_CARD.size,
          height: OPTION_CARD.size,
          borderRadius: 7,
          border: '1px solid var(--border-neutral-light-selected)',
        }}
      />
      {options[0]}
      {checkbox}

      <div
        className='absolute bg-(--background-common-surface) border border-(--border-common-card-on-surface)'
        style={{
          left: OPTION_CARD_LEFTS[1],
          top: OPTION_CARD.top,
          width: OPTION_CARD.size,
          height: OPTION_CARD.size,
          borderRadius: 9,
        }}
      />
      {options[1]}

      <div
        className='absolute bg-(--background-common-surface) border border-(--border-common-card-on-surface)'
        style={{
          left: OPTION_CARD_LEFTS[2],
          top: OPTION_CARD.top,
          width: OPTION_CARD.size,
          height: OPTION_CARD.size,
          borderRadius: 9,
        }}
      />
      {options[2]}

      <div
        style={{
          position: 'absolute',
          left: 273,
          top: 20,
          width: 15,
          height: 133,
          borderRadius: 8.85,
          background: 'linear-gradient(-90deg, #f7f8f9 0%, rgba(247, 248, 249, 0) 100%)',
        }}
      />
    </>
  );
}
