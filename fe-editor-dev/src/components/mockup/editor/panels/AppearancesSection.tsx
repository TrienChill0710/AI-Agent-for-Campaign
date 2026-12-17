'use client';

import type React from 'react';
import type { Key } from 'react-aria-components';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import type { BlendingMode } from '@makeit-pod/core/mockup/model/mockup';
import { blendingModeSections } from './blendingModeOptions';

interface AppearancesValues {
  opacity: number;
  blendingMode: BlendingMode;
}

interface AppearancesSectionProps {
  values: AppearancesValues;
  onChange?: (values: AppearancesValues) => void;
}

export const AppearancesSection: React.FC<AppearancesSectionProps> = ({ values, onChange }) => {
  const handleOpacityChange = (opacity: number) => onChange?.({ ...values, opacity });

  const handleBlendingModeChange = (key: Key | null) => {
    if (key) onChange?.({ ...values, blendingMode: key as BlendingMode });
  };

  return (
    <div className='flex flex-col gap-4'>
      <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4'>Appearances</p>

      <SliderInputField
        label='Opacity'
        value={values.opacity}
        onChange={handleOpacityChange}
        min={0}
        max={100}
        unit='%'
      />

      <Select
        triggerClassName='h-9!'
        label='Blending mode'
        selectedKey={values.blendingMode}
        onSelectionChange={handleBlendingModeChange}
        className='w-full!'
      >
        {blendingModeSections.map((section, idx) => (
          <SelectSection key={idx}>
            {section.items.map((opt) => (
              <SelectItem key={opt.value} id={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectSection>
        ))}
      </Select>
    </div>
  );
};
