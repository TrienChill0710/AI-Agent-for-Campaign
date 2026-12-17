'use client';

import type { ReactNode } from 'react';
import Select, { SelectItem } from '@/components/system/Select/Select';
import TextField from '@/components/system/TextField/TextField';
import BaseSettingCheckboxes from './BaseSettingCheckboxes';
import CustomCssSection from './CustomCssSection';
import DetailSection from './DetailSection';
import { detailSelectProps } from './detailStyles';
import type { OptionFormProps } from './types';

const FIXED_TYPE_KEY = 'fixed_type';

interface FixedTypeOptionFormProps extends Omit<OptionFormProps, 'onTypeChange'> {
  typeLabel: string;
  children?: ReactNode;
}

export default function FixedTypeOptionForm({
  option,
  typeLabel,
  children,
  onLabelChange,
  onSettingsChange,
}: FixedTypeOptionFormProps) {
  const { settings } = option;

  return (
    <>
      <DetailSection title='General setting' titleGap='gap-5'>
        <Select label='Type' selectedKey={FIXED_TYPE_KEY} isDisabled {...detailSelectProps}>
          <SelectItem key={FIXED_TYPE_KEY} id={FIXED_TYPE_KEY}>
            {typeLabel}
          </SelectItem>
        </Select>
        <TextField size='xs' label='Option label' value={option.label} onChange={onLabelChange} />
        {children}
      </DetailSection>

      <DetailSection title='Additional settings' titleGap='gap-3'>
        <BaseSettingCheckboxes settings={settings} onChange={onSettingsChange} />
      </DetailSection>

      <CustomCssSection
        value={settings.customCss}
        onChange={(customCss) => onSettingsChange({ customCss })}
      />
    </>
  );
}
