'use client';

import type React from 'react';
import { useRef } from 'react';
import AssetCard, { AssetCardFooter, AssetCardMedia } from '@/components/assets/AssetCard';
import CardActionsMenu, {
  CARD_MENU_TRIGGER,
  type CardMenuItem,
} from '@/components/library/CardActionsMenu';
import Popover from '@/components/system/Popover/Popover';
import {
  OBJECT_CARD_ACTION_LABEL,
  OBJECT_NAME_MAX_LENGTH,
} from '@/constants/artworkObject.constants';
import type { ArtworkContextAction } from '@/types/artwork.types';
import type { ArtworkLibraryEntry, ArtworkObjectFolder } from '@/stores/artwork/objectStore';
import styles from '@/components/artwork/artwork.module.css';
import MoveToFolderPanel from './MoveToFolderPanel';
import { ObjectFolderArt } from './ObjectFolderCard';
import ObjectThumbnail from './ObjectThumbnail';

export interface CardMovePanel {
  isOpen: boolean;
  moveFolderId: string | null;
  folders: ArtworkObjectFolder[];
  objectCounts: Record<string, number>;
  onFolderChange: (folderId: string) => void;
  onSubmit: () => void;
  onClose: () => void;
  onCreateFolder: () => void;
}

export interface ManageObjectCardProps {
  entry: ArtworkLibraryEntry;
  isSelected: boolean;
  /** Any card is selected, so a click on a card toggles it. */
  isSelectionMode: boolean;
  isMenuOpen: boolean;
  isRenaming: boolean;
  movePanel: CardMovePanel;
  onToggleSelect: (id: string) => void;
  /** Folder cards open the folder; ignored while selecting or renaming. */
  onOpen?: () => void;
  onMenuOpenChange: (id: string, isOpen: boolean) => void;
  onRename: () => void;
  onDuplicate: () => void;
  onMoveToFolder: () => void;
  onDelete: () => void;
  /** Only inside a folder (object cards), as in the artwork listing. */
  onRemoveFromFolder?: () => void;
  onRenameSave: (name: string) => void;
  onRenameCancel: () => void;
}

const TYPOGRAPHY = { title: 't14-semibold' };

/** Manage-modal card, built on the same `AssetCard` parts as the artwork listing's `ArtworkCard`. */
export default function ManageObjectCard({
  entry,
  isSelected,
  isSelectionMode,
  isMenuOpen,
  isRenaming,
  movePanel,
  onToggleSelect,
  onOpen,
  onMenuOpenChange,
  onRename,
  onDuplicate,
  onMoveToFolder,
  onDelete,
  onRemoveFromFolder,
  onRenameSave,
  onRenameCancel,
}: ManageObjectCardProps): React.ReactElement {
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isFolder = entry.kind === 'folder';

  // Folders can't be moved; "Remove from folder" only exists inside a folder.
  const actions: Array<[ArtworkContextAction, (() => void) | undefined]> = [
    ['rename', onRename],
    ['duplicate', onDuplicate],
    ['move', isFolder ? undefined : onMoveToFolder],
    ['remove_from_folder', isFolder ? undefined : onRemoveFromFolder],
    ['delete', onDelete],
  ];
  const menuItems: CardMenuItem[] = actions.flatMap(([key, onAction]) =>
    onAction ? [{ key, label: OBJECT_CARD_ACTION_LABEL[key], onAction }] : [],
  );

  return (
    <AssetCard
      name={entry.name}
      onPress={isRenaming || isSelectionMode ? undefined : onOpen}
      shape='folder'
      isHighlighted={isMenuOpen || isRenaming || movePanel.isOpen}
      className='relative'
      selection={
        isFolder
          ? undefined
          : {
              isChecked: isSelected,
              onCheckedChange: () => onToggleSelect(entry.id),
              isSelectionMode,
            }
      }
    >
      <AssetCardMedia
        aspect='square'
        isFramed={false}
        isSelected={isSelected}
        className={
          isFolder
            ? 'flex items-center'
            : `${styles.artworkPreview} ${isSelected ? styles.artworkPreviewSelected : ''}`
        }
      >
        {isFolder ? (
          <ObjectFolderArt folder={entry} />
        ) : (
          <ObjectThumbnail
            seed={entry.thumbnailSeed}
            src={entry.thumbnailUrl}
            className='h-3/5 w-3/5'
          />
        )}
      </AssetCardMedia>

      <AssetCardFooter
        typography={TYPOGRAPHY}
        rename={{
          isEditing: isRenaming,
          maxLength: OBJECT_NAME_MAX_LENGTH,
          onSave: onRenameSave,
          onCancel: onRenameCancel,
        }}
        menu={
          <CardActionsMenu
            name={entry.name}
            items={menuItems}
            triggerRef={menuButtonRef}
            isTriggerPinned={movePanel.isOpen}
            triggerClassName={`${CARD_MENU_TRIGGER} ${styles.artworkMenuButton}`}
            menuClassName={styles.contextMenuList}
            itemClassName={styles.contextMenuMenuItem}
            onOpenChange={(open) => onMenuOpenChange(entry.id, open)}
          />
        }
      />

      {movePanel.isOpen && (
        <Popover
          isOpen
          triggerRef={menuButtonRef}
          placement='left bottom'
          className='z-110! overflow-hidden'
          onOpenChange={(open) => {
            if (!open) movePanel.onClose();
          }}
        >
          <MoveToFolderPanel
            withinPopover
            moveFolderId={movePanel.moveFolderId}
            folders={movePanel.folders}
            objectCounts={movePanel.objectCounts}
            onClose={movePanel.onClose}
            onCreateFolder={movePanel.onCreateFolder}
            onMoveFolderChange={movePanel.onFolderChange}
            onSubmit={movePanel.onSubmit}
          />
        </Popover>
      )}
    </AssetCard>
  );
}
