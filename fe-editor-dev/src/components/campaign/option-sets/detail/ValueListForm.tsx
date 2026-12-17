'use client';

import { Plus } from 'lucide-react';
import { Button as RACButton } from 'react-aria-components';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import TextField from '@/components/system/TextField/TextField';
import type { OptionValue } from '@makeit-pod/core/personalization/options/types';
import BaseSettingCheckboxes from './BaseSettingCheckboxes';
import CustomCssSection from './CustomCssSection';
import DefaultValueSelect from './DefaultValueSelect';
import DetailSection from './DetailSection';
import DisplayFontField from './DisplayFontField';
import OptionValueList from './OptionValueList';
import TypeSelect from './TypeSelect';
import type { OptionFormProps } from './types';
import { canEditOptionValues } from '@/lib/campaign/campaignOptionSets';

interface ValueListFormProps extends OptionFormProps {
  conditionUsersOf: (valueId: string) => string[];
  onValueChange: (valueId: string, patch: Partial<OptionValue>) => void;
  onReorder: (from: number, to: number) => void;
  onAddValue: () => void;
  onRemoveValue: (valueId: string) => void;
  onChangeThumbnail: (valueId: string, value: ThumbnailValue) => Promise<boolean>;
  isTypeLocked?: boolean;
}

export default function ValueListForm({
  option,
  onLabelChange,
  onTypeChange,
  onSettingsChange,
  allowedTypes,
  conditionUsersOf,
  onValueChange,
  onReorder,
  onAddValue,
  onRemoveValue,
  onChangeThumbnail,
  isTypeLocked,
}: ValueListFormProps) {
  const { settings } = option;
  const isDropdown = option.type === 'dropdown' || option.type === 'dropdown_swatch';
  const showThumbnail = option.type === 'dropdown_swatch' || option.type === 'image_vector_swatch';
  const canEditValues = canEditOptionValues(option);

  const labelField = (
    <TextField
      size='xs'
      label='Option label'
      value={option.label}
      onChange={onLabelChange}
      className='min-w-0 flex-1'
    />
  );

  return (
    <>
      <DetailSection title='General setting' titleGap='gap-5'>
        <TypeSelect
          value={option.type}
          onChange={onTypeChange}
          isDisabled={isTypeLocked}
          types={allowedTypes}
        />
        {isDropdown ? (
          <div className='flex gap-5'>
            {labelField}
            <TextField
              size='xs'
              label='Placeholder'
              value={settings.placeholder}
              onChange={(placeholder) => onSettingsChange({ placeholder })}
              className='min-w-0 flex-1'
            />
          </div>
        ) : (
          labelField
        )}
      </DetailSection>

      <DetailSection
        title={isDropdown ? 'Dropdown value' : 'Swatch value'}
        titleGap='gap-3'
        action={
          canEditValues && (
            <RACButton
              className='flex cursor-pointer items-center gap-2 text-(--content-neutral-medium) t12-medium'
              onPress={onAddValue}
            >
              <Plus size={16} aria-hidden='true' />
              Add new
            </RACButton>
          )
        }
        footer={
          <>
            {option.type === 'text_swatch' && (
              <DisplayFontField
                value={settings.displayFont}
                onChange={(displayFont) => onSettingsChange({ displayFont })}
              />
            )}
            <DefaultValueSelect
              values={settings.values}
              selectedId={settings.defaultValueId}
              onChange={(defaultValueId) => onSettingsChange({ defaultValueId })}
            />
          </>
        }
      >
        <OptionValueList
          values={settings.values}
          showThumbnail={showThumbnail}
          canEditValues={canEditValues}
          conditionUsersOf={conditionUsersOf}
          onValueChange={onValueChange}
          onReorder={onReorder}
          onRemove={onRemoveValue}
          onChangeThumbnail={onChangeThumbnail}
        />
        <BaseSettingCheckboxes settings={settings} onChange={onSettingsChange} />
      </DetailSection>

      <CustomCssSection
        value={settings.customCss}
        onChange={(customCss) => onSettingsChange({ customCss })}
      />
    </>
  );
}
