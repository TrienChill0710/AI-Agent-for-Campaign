'use client';

import { PanelRightOpen } from 'lucide-react';
import { AssetAddButton, AssetToolbarButton } from '@/components/assets/AssetPageFrame';
import AssetSyncButton from '@/components/assets/AssetSyncButton';
import AddCollectionDropdown from '@/components/library/collection/AddCollectionDropdown';
import HiddenFileInputs from '@/components/upload/HiddenFileInputs';
import type { AssetUploadControls } from '@/interfaces/folderTreeAsset.interface';

interface AssetUploadActionsProps {
  upload: AssetUploadControls;
  onToggleInfo: () => void;
  filesOnly?: boolean;
  sync?: { libraryId: number | string; noun: string };
}

/** The toolbar of a screen that takes uploads: the info panel toggle, then Add. */
export default function AssetUploadActions({
  upload,
  onToggleInfo,
  filesOnly = false,
  sync,
}: AssetUploadActionsProps) {
  return (
    <>
      <div className='flex items-center'>
        {sync ? <AssetSyncButton libraryId={sync.libraryId} noun={sync.noun} /> : null}
        <AssetToolbarButton iconElement={<PanelRightOpen size={16} />} onPress={onToggleInfo}>
          Info
        </AssetToolbarButton>
      </div>
      <div className='ml-0.5'>
        {filesOnly ? (
          <AssetAddButton onPress={upload.handleUploadImages} />
        ) : (
          <AddCollectionDropdown
            onUploadImages={upload.handleUploadImages}
            onUploadFolders={upload.handleUploadFolders}
          />
        )}
      </div>
    </>
  );
}

/** The file pickers Add opens, kept outside the scrolling grid. */
export function AssetUploadInputs({ upload }: { upload: AssetUploadControls }) {
  return (
    <HiddenFileInputs
      imageInputRef={upload.imageInputRef}
      folderInputRef={upload.folderInputRef}
      handleFileChange={upload.handleFileChange}
      accept={upload.accept}
    />
  );
}
