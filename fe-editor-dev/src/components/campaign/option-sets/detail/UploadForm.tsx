'use client';

import TextField from '@/components/system/TextField/TextField';
import BaseSettingCheckboxes from './BaseSettingCheckboxes';
import CustomCssSection from './CustomCssSection';
import DetailSection from './DetailSection';
import InitialImageDropzone from './InitialImageDropzone';
import SettingCheckbox from './SettingCheckbox';
import type { OptionFormProps } from './types';

interface UploadFormProps extends OptionFormProps {
  onUpload: (file: File) => void;
}

export default function UploadForm({
  option,
  onLabelChange,
  onSettingsChange,
  onUpload,
}: UploadFormProps) {
  const { settings } = option;
  const isImage = option.type === 'image_upload';

  return (
    <>
      <DetailSection title={isImage ? 'General settings' : 'General setting'} titleGap='gap-5'>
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
            label='Button CTA'
            value={settings.buttonCta}
            onChange={(buttonCta) => onSettingsChange({ buttonCta })}
            className='min-w-0 flex-1'
          />
        </div>
      </DetailSection>

      <DetailSection title={isImage ? 'Advanced settings' : 'Advanced setting'} titleGap='gap-3'>
        <BaseSettingCheckboxes settings={settings} onChange={onSettingsChange} />
        {isImage && (
          <>
            <SettingCheckbox
              label='Min. Image width (px)'
              isSelected={settings.minWidthEnabled}
              onChange={(minWidthEnabled) => onSettingsChange({ minWidthEnabled })}
            >
              <TextField
                size='xs'
                aria-label='Min. Image width (px)'
                placeholder='0'
                inputMode='numeric'
                value={settings.minWidth}
                onChange={(minWidth) => onSettingsChange({ minWidth })}
              />
            </SettingCheckbox>
            <SettingCheckbox
              label='Max. Image width (px)'
              isSelected={settings.maxWidthEnabled}
              onChange={(maxWidthEnabled) => onSettingsChange({ maxWidthEnabled })}
            >
              <TextField
                size='xs'
                aria-label='Max. Image width (px)'
                placeholder='0'
                inputMode='numeric'
                value={settings.maxWidth}
                onChange={(maxWidth) => onSettingsChange({ maxWidth })}
              />
            </SettingCheckbox>
            <SettingCheckbox
              label='Initial image'
              isSelected={settings.initialImageEnabled}
              onChange={(initialImageEnabled) => onSettingsChange({ initialImageEnabled })}
            >
              <InitialImageDropzone
                image={settings.initialImage}
                isUploading={settings.isUploadingInitialImage}
                onUpload={onUpload}
              />
            </SettingCheckbox>
          </>
        )}
      </DetailSection>

      <CustomCssSection
        value={settings.customCss}
        onChange={(customCss) => onSettingsChange({ customCss })}
      />
    </>
  );
}
