'use client';

import type { ComponentProps, ReactNode } from 'react';
import AssetDetailsSection, { type AssetDetailRow } from '@/components/assets/AssetDetailsSection';
import AssetElementsSection, { type AssetElement } from '@/components/assets/AssetElementsSection';
import AssetInfoPanelNameField from '@/components/assets/AssetInfoPanelNameField';
import AssetInfoPanelThumbnail from '@/components/assets/AssetInfoPanelThumbnail';
import type ChangeThumbnailModal from '@/components/library/ChangeThumbnailModal';
import type {
  ThumbnailCrop,
  ThumbnailFileRule,
  ThumbnailPicker,
  ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import TagsSection, { type TagsSectionProps } from '@/components/common/TagsSection';
import { assetPanelClass } from '@/constants/assets.constant';

export type { AssetDetailRow, AssetElement };

export interface InfoPanelThumbnail {
  src?: string;
  source?: string;
  preview?: ReactNode;
  previewFit?: 'inset' | 'fill';
  onSave?: (value: ThumbnailValue) => unknown;
  isSaving?: boolean;
  picker?: ThumbnailPicker;
  crop?: ThumbnailCrop;
  defaultColor?: ComponentProps<typeof ChangeThumbnailModal>['defaultColor'];
  imageBackdrop?: string;
  fileRule?: ThumbnailFileRule;
}

export interface AssetInfoPanelProps {
  thumbnail?: InfoPanelThumbnail;
  name: string;
  onNameChange: (next: string) => void;
  onNameCommit?: () => void;
  onNameCancel?: () => void;
  nameErrorLabel: string;
  tags?: Omit<TagsSectionProps, 'className'>;
  elements?: AssetElement[];
  elementsLoading?: boolean;
  onSelectElement?: (id: AssetElement['id']) => void;
  details: AssetDetailRow[];
  deleteLabel?: string;
  onDelete?: () => void;
  onClose?: () => void;
}

export default function AssetInfoPanel({
  thumbnail,
  name,
  onNameChange,
  onNameCommit,
  onNameCancel,
  nameErrorLabel,
  tags,
  elements,
  elementsLoading,
  onSelectElement,
  details,
  deleteLabel,
  onDelete,
  onClose,
}: AssetInfoPanelProps) {
  return (
    <aside className={`${assetPanelClass} min-h-0 overflow-y-auto`}>
      <div className='flex min-h-full flex-col justify-between gap-4'>
        <div className='flex flex-col gap-4'>
          <div className='flex flex-col gap-3 px-5 pb-1'>
            <AssetInfoPanelThumbnail
              thumbnail={thumbnail?.src}
              thumbnailSource={thumbnail?.source}
              preview={thumbnail?.preview}
              previewFit={thumbnail?.previewFit}
              name={name}
              onClose={onClose}
              onSaveThumbnail={thumbnail?.onSave}
              isSavingThumbnail={thumbnail?.isSaving}
              picker={thumbnail?.picker}
              crop={thumbnail?.crop}
              defaultColor={thumbnail?.defaultColor}
              imageBackdrop={thumbnail?.imageBackdrop}
              fileRule={thumbnail?.fileRule}
            />
            <AssetInfoPanelNameField
              name={name}
              onChange={onNameChange}
              onCommit={onNameCommit}
              onCancel={onNameCancel}
              errorLabel={nameErrorLabel}
            />
          </div>
          {tags && <TagsSection {...tags} className='px-5!' />}
          {(elements || elementsLoading) && (
            <AssetElementsSection
              elements={elements ?? []}
              isLoading={elementsLoading}
              onSelect={onSelectElement}
            />
          )}
          <AssetDetailsSection details={details} />
        </div>
        {deleteLabel && (
          <button
            type='button'
            onClick={onDelete}
            className='mx-auto w-max cursor-pointer rounded-sm t12-medium text-(--content-primary-default) outline-none hover:text-(--content-danger-default) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
          >
            {deleteLabel}
          </button>
        )}
      </div>
    </aside>
  );
}
