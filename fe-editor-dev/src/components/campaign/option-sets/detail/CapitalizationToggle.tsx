'use client';

import { Minus } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import CaseLower from '@/assets/icons/campaign/case-lower.svg';
import CaseSentence from '@/assets/icons/campaign/case-sentence.svg';
import CaseUpper from '@/assets/icons/campaign/case-upper.svg';
import { CAPITALIZATION_OPTIONS } from '@/constants/campaign.constants';
import type { Capitalization } from '@makeit-pod/core/personalization/options/types';

const ICONS: Record<Capitalization, ComponentType<SVGProps<SVGSVGElement>>> = {
  none: Minus,
  capitalize: CaseSentence,
  uppercase: CaseUpper,
  lowercase: CaseLower,
};

interface CapitalizationToggleProps {
  value: Capitalization;
  onChange: (value: Capitalization) => void;
}

export default function CapitalizationToggle({ value, onChange }: CapitalizationToggleProps) {
  return (
    <ToggleButtonGroup
      aria-label='Capitalization (letter case)'
      selectionMode='single'
      disallowEmptySelection
      selectedKeys={new Set([value])}
      onSelectionChange={(keys) => {
        const [key] = keys;
        if (key) onChange(key as Capitalization);
      }}
      className='flex h-9 w-full items-center gap-1 rounded-xl border border-(--border-neutral-light) p-0.5'
    >
      {CAPITALIZATION_OPTIONS.map(({ key, label }) => {
        const Icon = ICONS[key];
        return (
          <ToggleButton
            key={key}
            id={key}
            aria-label={label}
            className='flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center radius-10 p-2.5 text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light) data-selected:bg-(--background-neutral-light)'
          >
            <Icon width={16} height={16} aria-hidden='true' />
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
}
