'use client';

import type React from 'react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import Text from '@/components/system/Text/Text';
import { MockupPanelTitle } from './MockupPanelTitle';

interface BackgroundPropertiesPanelProps {
  color: string;
  width: number;
  height: number;
  isColorPanelOpen: boolean;
  onOpenColorPanel: () => void;
}

const noop = () => {};

export const BackgroundPropertiesPanel: React.FC<BackgroundPropertiesPanelProps> = ({
  color,
  width,
  height,
  isColorPanelOpen,
  onOpenColorPanel,
}) => (
  <>
    <MockupPanelTitle title='Background' />

    <div className='flex shrink-0 flex-col gap-4 border-b border-(--border-common-card-on-surface) px-4 py-5'>
      <Text size='12' weight='semibold' color='muted'>
        Fill
      </Text>
      <button
        type='button'
        aria-label='Choose fill color'
        aria-expanded={isColorPanelOpen}
        onClick={onOpenColorPanel}
        className={`flex h-9 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
          isColorPanelOpen
            ? 'border-(--border-primary-light-selected)'
            : 'border-(--border-common-card-on-surface) hover:bg-(--background-neutral-subtle)'
        }`}
      >
        <span
          className='size-5 shrink-0 rounded-full border border-(--color-black-alpha-100)'
          style={{ backgroundColor: color }}
        />
        <span className='t12-regular flex items-center gap-1 text-(--content-neutral-strong)'>
          <span>#</span>
          <span>{color.replace('#', '').toUpperCase()}</span>
        </span>
      </button>
    </div>

    <div className='flex shrink-0 flex-col gap-4 px-4 py-5'>
      <div className='flex items-center gap-1'>
        <Text size='12' weight='semibold' color='muted'>
          Transform
        </Text>
        <span className='t10-medium text-(--content-neutral-medium)'>px</span>
      </div>
      <div className='flex items-center gap-2'>
        <LabeledNumberInput label='W' value={width} onChange={noop} readOnly integerOnly />
        <LabeledNumberInput label='H' value={height} onChange={noop} readOnly integerOnly />
      </div>
    </div>
  </>
);
