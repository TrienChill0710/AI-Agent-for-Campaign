'use client';

import type React from 'react';
import { Info } from 'lucide-react';
import Toggle from '@/components/system/Toggle/Toggle';
import { InfoBubble } from '@/components/artwork/editor/panels/image/InfoBubble';

export default function PersonalizeToggleRow({
  label,
  isSelected,
  onChange,
  isDisabled = false,
  disabledHint,
  size = 'sm',
  hintWidth = 290,
}: {
  label: string;
  isSelected: boolean;
  onChange: (value: boolean) => void;
  isDisabled?: boolean;
  disabledHint?: string;
  /** `md` is the 14px title of the text options. */
  size?: 'sm' | 'md';
  hintWidth?: number;
}): React.ReactElement {
  return (
    <div className='flex items-center justify-between'>
      <div
        className={`${size === 'md' ? 't14-semibold' : 't12-semibold'} flex items-center gap-1 ${
          isDisabled ? 'text-(--content-neutral-light)' : 'text-(--content-neutral-strong)'
        }`}
      >
        {label}
        {isDisabled && disabledHint ? (
          <InfoBubble text={disabledHint} width={hintWidth} placement='top'>
            <Info size={12} className='cursor-pointer text-(--content-neutral-light)' />
          </InfoBubble>
        ) : null}
      </div>
      <Toggle
        aria-label={label}
        isSelected={isSelected}
        onChange={onChange}
        isDisabled={isDisabled}
      />
    </div>
  );
}
