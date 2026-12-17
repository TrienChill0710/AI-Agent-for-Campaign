'use client';

import Select, { SelectItem } from '@/components/system/Select/Select';
import TextField from '@/components/system/TextField/TextField';
import { INPUT_RESTRICTION_OPTIONS } from '@/constants/campaign.constants';
import type { InputRestriction } from '@makeit-pod/core/personalization/options/types';
import BaseSettingCheckboxes from './BaseSettingCheckboxes';
import CapitalizationToggle from './CapitalizationToggle';
import CustomCssSection from './CustomCssSection';
import DetailSection from './DetailSection';
import SettingCheckbox from './SettingCheckbox';
import TypeSelect from './TypeSelect';
import { detailLabelClass, detailSelectProps } from './detailStyles';
import type { OptionFormProps } from './types';

export default function TextInputForm({
  option,
  onLabelChange,
  onTypeChange,
  onSettingsChange,
  allowedTypes,
}: OptionFormProps) {
  const { settings } = option;

  return (
    <>
      <DetailSection title='General setting' titleGap='gap-5'>
        <TypeSelect value={option.type} onChange={onTypeChange} types={allowedTypes} />
        <div className='flex gap-5'>
          <TextField
            size='xs'
            label='Option label'
            value={option.label}
            onChange={onLabelChange}
            className='min-w-0 flex-1'
          />
          <TextField
            size='xs'
            label='Placeholder'
            value={settings.placeholder}
            onChange={(placeholder) => onSettingsChange({ placeholder })}
            className='min-w-0 flex-1'
          />
        </div>
        <TextField
          size='xs'
          label='Initial value'
          placeholder='eg: Type your name'
          value={settings.initialValue}
          onChange={(initialValue) => onSettingsChange({ initialValue })}
        />
        <div className='flex flex-col gap-2'>
          <span className={detailLabelClass}>Capitalization (letter case)</span>
          <CapitalizationToggle
            value={settings.capitalization}
            onChange={(capitalization) => onSettingsChange({ capitalization })}
          />
        </div>
        <div className='flex gap-5'>
          <TextField
            size='xs'
            label='Max. length'
            placeholder='Number of characters'
            inputMode='numeric'
            value={settings.maxLength}
            onChange={(maxLength) => onSettingsChange({ maxLength })}
            className='w-44! shrink-0'
          />
          <Select
            label='Restrict input'
            placeholder='Select...'
            selectedKey={settings.restriction}
            onSelectionChange={(key) => onSettingsChange({ restriction: key as InputRestriction })}
            {...detailSelectProps}
            className='min-w-0! flex-1'
          >
            {INPUT_RESTRICTION_OPTIONS.map(({ key, label }) => (
              <SelectItem key={key} id={key}>
                {label}
              </SelectItem>
            ))}
          </Select>
        </div>
      </DetailSection>

      <DetailSection title='Additional settings' titleGap='gap-3'>
        <BaseSettingCheckboxes settings={settings} onChange={onSettingsChange} />
        <SettingCheckbox
          label='Allow emojis'
          isSelected={settings.allowEmojis}
          onChange={(allowEmojis) => onSettingsChange({ allowEmojis })}
        />
        <SettingCheckbox
          label='Add chains to nameplate'
          isSelected={settings.addChains}
          onChange={(addChains) => onSettingsChange({ addChains })}
        />
        <SettingCheckbox
          label='Trim text'
          isSelected={settings.trimText}
          onChange={(trimText) => onSettingsChange({ trimText })}
        />
      </DetailSection>

      <CustomCssSection
        value={settings.customCss}
        onChange={(customCss) => onSettingsChange({ customCss })}
      />
    </>
  );
}
