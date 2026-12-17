'use client';

import { Plus } from 'lucide-react';
import { TOOLBAR_ICON_ONLY, TOOLBAR_LABEL } from '@/components/assets/AssetPageFrame';
import Button from '@/components/system/Button/Button';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';

const POPOVER = 'border-0! shadow-(--effect-elevation-bottom-100)!';
const MENU = 'w-38! min-w-38! gap-1!';
const ITEM = 'text-(--content-neutral-medium)! data-hovered:text-(--content-primary-default)!';

interface AddCollectionDropdownProps {
  onNewFolder?: () => void;
  onUploadImages?: () => void;
  onUploadFolders?: () => void;
}

export default function AddCollectionDropdown({
  onNewFolder,
  onUploadImages,
  onUploadFolders,
}: AddCollectionDropdownProps) {
  return (
    <MenuTrigger>
      <Button
        variant='fill'
        color='neutral'
        size='small'
        icon='left'
        iconElement={<Plus size={16} />}
        className={`h-9! ${TOOLBAR_ICON_ONLY}`}
      >
        <span className={TOOLBAR_LABEL}>Add</span>
      </Button>
      <Menu
        placement='bottom end'
        onAction={(key) => {
          if (key === 'new-folder') onNewFolder?.();
          if (key === 'images') onUploadImages?.();
          if (key === 'folders') onUploadFolders?.();
        }}
        className={MENU}
        popoverClassName={POPOVER}
      >
        {onNewFolder && (
          <MenuItem id='new-folder' className={ITEM}>
            New folder
          </MenuItem>
        )}
        <MenuItem id='images' className={ITEM}>
          Upload files
        </MenuItem>
        <MenuItem id='folders' className={ITEM}>
          Upload folders
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
}
