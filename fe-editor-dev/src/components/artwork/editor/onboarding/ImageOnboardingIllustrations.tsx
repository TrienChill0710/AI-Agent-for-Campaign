'use client';

import type React from 'react';
import NextImage from 'next/image';
import {
  IllustrationFrame,
  OptionPickerPanel,
  PlaceholderCursor,
  UploadPlaceholderCard,
  illustrationLabel,
} from '@/components/artwork/editor/onboarding/OnboardingIllustrationFrame';

const ASSET_BASE = '/images/image-layer/onboarding';

const EGG_ICON = { size: 20, left: 246, top: 100, artSize: 82.3333 };
const EGG_ART_OFFSET = (EGG_ICON.artSize - EGG_ICON.size) / 2;

const placeholderLabel: React.CSSProperties = {
  ...illustrationLabel,
  fontSize: 9.19,
  lineHeight: '12.25px',
};

export function DynamicImageIllustration(): React.ReactElement {
  return (
    <IllustrationFrame borderRadius={12}>
      <NextImage
        src={`${ASSET_BASE}/dyn-card.svg`}
        alt=''
        width={95}
        height={124}
        unoptimized
        style={{ position: 'absolute', left: 18, top: 18 }}
      />

      <OptionPickerPanel
        options={[
          <NextImage
            key='flower'
            src={`${ASSET_BASE}/dyn-flower.svg`}
            alt=''
            width={20}
            height={20}
            unoptimized
            style={{ position: 'absolute', left: 152, top: 100 }}
          />,
          <NextImage
            key='drama'
            src={`${ASSET_BASE}/dyn-drama.svg`}
            alt=''
            width={20}
            height={20}
            unoptimized
            style={{ position: 'absolute', left: 199, top: 100 }}
          />,
          <NextImage
            key='egg'
            src={`${ASSET_BASE}/dyn-egg.svg`}
            alt=''
            width={EGG_ICON.artSize}
            height={EGG_ICON.artSize}
            unoptimized
            style={{
              position: 'absolute',
              left: EGG_ICON.left - EGG_ART_OFFSET,
              top: EGG_ICON.top - EGG_ART_OFFSET,
              maxWidth: 'none',
            }}
          />,
        ]}
        checkbox={
          <NextImage
            src={`${ASSET_BASE}/dyn-checkbox.svg`}
            alt=''
            width={12}
            height={12}
            unoptimized
            style={{ position: 'absolute', left: 175, top: 86 }}
          />
        }
      />
    </IllustrationFrame>
  );
}

export function ImagePlaceholderIllustration(): React.ReactElement {
  return (
    <IllustrationFrame borderRadius={8}>
      <UploadPlaceholderCard label='Upload photo' labelStyle={placeholderLabel} />

      <div
        className='flex items-center justify-center'
        style={{ position: 'absolute', left: 167.34, top: 94.97, width: 45.223, height: 52.024 }}
      >
        <div
          className='relative overflow-hidden'
          style={{
            width: 34.891,
            height: 44.51,
            borderRadius: 4,
            border: '1px solid #e3e3e3',
            boxShadow: '0px 4px 20px -8px rgba(0,0,0,0.2)',
            transform: 'rotate(-15deg)',
          }}
        >
          <NextImage
            src={`${ASSET_BASE}/ph-photo.png`}
            alt=''
            width={36.67}
            height={48.71}
            style={{
              position: 'absolute',
              left: '-2.78%',
              top: '-5.11%',
              width: '105.11%',
              height: '109.43%',
              maxWidth: 'none',
            }}
          />
        </div>
      </div>

      <PlaceholderCursor />
    </IllustrationFrame>
  );
}
