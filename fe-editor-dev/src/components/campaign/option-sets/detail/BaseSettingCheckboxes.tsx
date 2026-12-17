'use client';

import TextField from '@/components/system/TextField/TextField';
import type { OptionSettings } from '@makeit-pod/core/personalization/options/types';
import SettingCheckbox from './SettingCheckbox';

interface BaseSettingCheckboxesProps {
  settings: OptionSettings;
  onChange: (patch: Partial<OptionSettings>) => void;
}

export default function BaseSettingCheckboxes({ settings, onChange }: BaseSettingCheckboxesProps) {
  return (
    <>
      <SettingCheckbox
        label='Mark option as required'
        isSelected={settings.required}
        onChange={(required) => onChange({ required })}
      />
      <SettingCheckbox
        label='Show help text'
        isSelected={settings.helpTextEnabled}
        onChange={(helpTextEnabled) => onChange({ helpTextEnabled })}
      >
        <TextField
          size='xs'
          aria-label='Help text'
          placeholder='Your help text shows here'
          value={settings.helpText}
          onChange={(helpText) => onChange({ helpText })}
        />
      </SettingCheckbox>
    </>
  );
}
