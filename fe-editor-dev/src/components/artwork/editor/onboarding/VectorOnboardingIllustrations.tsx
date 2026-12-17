'use client';

import type React from 'react';
import NextImage from 'next/image';
import {
  IllustrationFrame,
  OptionPickerPanel,
  PlaceholderCursor,
  UploadPlaceholderCard,
} from '@/components/artwork/editor/onboarding/OnboardingIllustrationFrame';

const ASSET_BASE = '/images/vector-layer/onboarding';

export function DynamicVectorIllustration(): React.ReactElement {
  return (
    <IllustrationFrame borderRadius={12}>
      <div
        className='absolute overflow-hidden bg-(--background-common-surface)'
        style={{ left: 18, top: 18, width: 95, height: 124, borderRadius: 9 }}
      >
        <div style={{ position: 'absolute', left: 46, top: 55, width: 2, height: 33.5 }}>
          <NextImage
            src={`${ASSET_BASE}/dyn-stem.svg`}
            alt=''
            width={4.5}
            height={36}
            unoptimized
            style={{ position: 'absolute', left: -1.25, top: -1.25, maxWidth: 'none' }}
          />
        </div>
        <NextImage
          src={`${ASSET_BASE}/dyn-plant-frame.svg`}
          alt=''
          width={24}
          height={24}
          unoptimized
          style={{ position: 'absolute', left: 46, top: 67 }}
        />
        <div
          style={{
            position: 'absolute',
            left: 27,
            top: 60.5,
            width: 17,
            height: 17.9,
            transform: 'scaleX(-1)',
          }}
        >
          <NextImage
            src={`${ASSET_BASE}/dyn-leaf-a.svg`}
            alt=''
            fill
            unoptimized
            style={{ objectFit: 'fill' }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 35,
            top: 70.4,
            width: 11,
            height: 26.3,
            transform: 'scaleX(-1)',
          }}
        >
          <NextImage
            src={`${ASSET_BASE}/dyn-leaf-b.svg`}
            alt=''
            width={13.5}
            height={28.8}
            unoptimized
            style={{ position: 'absolute', left: -1.25, top: -1.25, maxWidth: 'none' }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 32.4,
            top: 31.4,
            width: 34,
            height: 34,
            transform: 'rotate(13.07deg)',
            filter: 'drop-shadow(0px 0px 16px rgba(0,0,0,0.1))',
          }}
        >
          <NextImage
            src={`${ASSET_BASE}/dyn-flower-lg.svg`}
            alt=''
            width={28.3}
            height={28.3}
            unoptimized
            style={{ position: 'absolute', left: 2.85, top: 2.85 }}
          />
        </div>
      </div>

      <OptionPickerPanel
        options={[
          <NextImage
            key='flower'
            src={`${ASSET_BASE}/dyn-flower-sm.svg`}
            alt=''
            width={16.7}
            height={16.7}
            unoptimized
            style={{ position: 'absolute', left: 153.7, top: 101.7 }}
          />,
          <NextImage
            key='drama'
            src={`${ASSET_BASE}/dyn-drama.svg`}
            alt=''
            width={18.3}
            height={18.3}
            unoptimized
            style={{ position: 'absolute', left: 199.8, top: 100.8 }}
          />,
          <NextImage
            key='egg'
            src={`${ASSET_BASE}/dyn-egg.svg`}
            alt=''
            width={18.3}
            height={18.3}
            unoptimized
            style={{
              position: 'absolute',
              left: 246.8,
              top: 100.8,
              filter: 'drop-shadow(0px 0px 16px rgba(0,0,0,0.1))',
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
            style={{ position: 'absolute', left: 175, top: 86, borderRadius: 6 }}
          />
        }
      />
    </IllustrationFrame>
  );
}

export function VectorPlaceholderIllustration(): React.ReactElement {
  return (
    <IllustrationFrame borderRadius={8}>
      <UploadPlaceholderCard label='Upload vector' />

      <div
        className='flex items-center justify-center'
        style={{ position: 'absolute', left: 158.98, top: 86.98, width: 62.04, height: 62.04 }}
      >
        <div
          className='relative shrink-0 overflow-hidden'
          style={{
            width: 46,
            height: 46,
            borderRadius: 4,
            border: '1px solid var(--border-neutral-light)',
            transform: 'rotate(-27.49deg)',
          }}
        >
          <NextImage
            src={`${ASSET_BASE}/ph-photo.png`}
            alt=''
            fill
            sizes='46px'
            style={{ objectFit: 'cover' }}
          />
        </div>
      </div>

      <PlaceholderCursor />
    </IllustrationFrame>
  );
}
