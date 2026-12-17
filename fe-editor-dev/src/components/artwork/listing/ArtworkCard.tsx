'use client';

import classNames from 'classnames';
import dayjs from 'dayjs';
import Image from 'next/image';
import { memo, useRef } from 'react';
import AssetCard, { AssetCardFooter, AssetCardMedia } from '@/components/assets/AssetCard';
import CardActionsMenu, {
  CARD_MENU_TRIGGER,
  type CardMenuItem,
} from '@/components/library/CardActionsMenu';
import type { CardRenameFieldStyle } from '@/components/library/CardRenameField';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import { useCardMovePopover } from '@/hooks/assets/useCardMovePopover';
import FolderArtwork from '@/assets/images/artwork/folder.svg';
import { routesConstant } from '@/constants/router.constant';
import type { ArtworkContextAction, ArtworkItem } from '@/types/artwork.types';
import { getArtworkItemKey, isArtworkFolderItem } from '@/types/artwork.types';
import styles from '@/components/artwork/artwork.module.css';

export interface ArtworkCardCollectionProps {
  currentFolderExists: boolean;
  moveFolderOptions: ArtworkItem[];
  projectCountsByFolderId: Record<string, number>;
  getItemTitle: (item: ArtworkItem) => string;
}

export interface ArtworkCardSelectionProps {
  selectedIds: Set<string>;
  openMenuId: string | null;
  handleSelectToggle: (item: ArtworkItem) => void;
  handleContextAction: (action: ArtworkContextAction, itemId?: string) => void;
  handleMenuOpenChange: (itemId: string, isOpen: boolean) => void;
  movePerCard: (itemId: string, targetFolderId: string) => Promise<boolean>;
  /** onCreated selects the new folder back in whichever popover opened the dialog. */
  openCreateFolderModal: (onCreated?: (folderId: string) => void) => void;
}

export interface ArtworkCardRenameProps {
  renamingId: string | null;
  getCardRename: (itemKey: string) =>
    | {
        isEditing: boolean;
        isSaving: boolean;
        emptyMessage: string;
        maxLength: number;
        field?: CardRenameFieldStyle;
        onSave: (name: string) => void;
        onCancel: () => void;
      }
    | undefined;
}

interface ArtworkCardProps {
  item: ArtworkItem;
  collection: ArtworkCardCollectionProps;
  selection: ArtworkCardSelectionProps;
  rename: ArtworkCardRenameProps;
}

const TYPOGRAPHY = { title: 't14-medium', subtitle: 't12-regular', gap: 'gap-1' };

function areArtworkCardPropsEqual(prev: ArtworkCardProps, next: ArtworkCardProps) {
  const prevKey = getArtworkItemKey(prev.item);
  const nextKey = getArtworkItemKey(next.item);

  if (prevKey !== nextKey || prev.item !== next.item) return false;
  if (prev.collection.getItemTitle(prev.item) !== next.collection.getItemTitle(next.item)) {
    return false;
  }
  if (prev.collection.currentFolderExists !== next.collection.currentFolderExists) return false;
  if (prev.collection.moveFolderOptions !== next.collection.moveFolderOptions) return false;
  if (prev.collection.projectCountsByFolderId !== next.collection.projectCountsByFolderId) {
    return false;
  }

  if (prev.selection.selectedIds.has(prevKey) !== next.selection.selectedIds.has(nextKey)) {
    return false;
  }
  if (prev.selection.selectedIds.size > 0 !== next.selection.selectedIds.size > 0) {
    return false;
  }
  if ((prev.selection.openMenuId === prevKey) !== (next.selection.openMenuId === nextKey)) {
    return false;
  }

  const prevRename = prev.rename.getCardRename(prevKey);
  const nextRename = next.rename.getCardRename(nextKey);
  if (Boolean(prevRename) !== Boolean(nextRename)) return false;
  if (prevRename && nextRename && prevRename.isSaving !== nextRename.isSaving) return false;

  return true;
}

function ArtworkCardComponent({ item, collection, selection, rename }: ArtworkCardProps) {
  const itemTitle = collection.getItemTitle(item);
  const itemKey = getArtworkItemKey(item);
  const isFolder = isArtworkFolderItem(item);
  const isSelected = selection.selectedIds.has(itemKey);
  const cardRename = rename.getCardRename(itemKey);
  const isRenaming = Boolean(cardRename?.isEditing);
  const isMenuOpen = selection.openMenuId === itemKey;
  const itemSubtitle = isFolder
    ? `${collection.projectCountsByFolderId[String(item.id)] ?? item.artworkCount ?? 0} Projects`
    : `Edited ${dayjs(item.updatedAt || item.createdAt).format('MMM D, YYYY')}`;

  const href = isFolder
    ? routesConstant.artworkFolder(item.id)
    : routesConstant.artworkEditor(item.id);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const movePopover = useCardMovePopover(
    isFolder ? undefined : (targetId) => selection.movePerCard(itemKey, String(targetId)),
  );

  const menuItems: CardMenuItem[] = [
    {
      key: 'rename',
      label: 'Rename',
      onAction: () => selection.handleContextAction('rename', itemKey),
    },
    ...(!isFolder
      ? [
          {
            key: 'duplicate',
            label: 'Duplicate',
            onAction: () => selection.handleContextAction('duplicate', itemKey),
          },
          {
            key: 'move',
            label: 'Move to folder',
            onAction: movePopover.open,
          },
          ...(collection.currentFolderExists
            ? [
                {
                  key: 'remove_from_folder',
                  label: 'Remove from folder',
                  onAction: () => selection.handleContextAction('remove_from_folder', itemKey),
                },
              ]
            : []),
        ]
      : []),
    {
      key: 'delete',
      label: 'Delete',
      onAction: () => selection.handleContextAction('delete', itemKey),
    },
  ];

  return (
    <AssetCard
      name={itemTitle}
      href={isRenaming ? undefined : href}
      shape='tile'
      isHighlighted={isMenuOpen || movePopover.isOpen}
      className='relative'
      selection={
        isFolder
          ? undefined
          : {
              isChecked: isSelected,
              onCheckedChange: () => selection.handleSelectToggle(item),
              isSelectionMode: selection.selectedIds.size > 0,
            }
      }
    >
      <AssetCardMedia
        aspect='project'
        isFramed={false}
        isSelected={isSelected}
        className={classNames(
          !isFolder && styles.artworkPreview,
          !isFolder && isSelected && styles.artworkPreviewSelected,
        )}
      >
        {isFolder ? (
          <FolderArtwork viewBox='0 0 216 166' className='absolute inset-0 h-full w-full' />
        ) : item.thumbnail ? (
          <div className='absolute inset-4 flex items-center justify-center'>
            <Image
              src={item.thumbnail}
              alt={itemTitle}
              width={0}
              height={0}
              unoptimized
              sizes='(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 20vw'
              className={classNames('h-auto max-h-full w-auto max-w-full', styles.artworkCanvas)}
            />
          </div>
        ) : null}
      </AssetCardMedia>

      <AssetCardFooter
        subtitle={itemSubtitle}
        rename={cardRename}
        typography={TYPOGRAPHY}
        menu={
          <CardActionsMenu
            name={itemTitle}
            items={menuItems}
            triggerRef={menuButtonRef}
            isTriggerPinned={movePopover.isOpen}
            triggerClassName={`${CARD_MENU_TRIGGER} ${styles.artworkMenuButton}`}
            menuClassName={styles.contextMenuList}
            itemClassName={styles.contextMenuMenuItem}
            onOpenChange={(isOpen) => selection.handleMenuOpenChange(itemKey, isOpen)}
          />
        }
      />

      {!isFolder && (
        <MoveToLibraryModal
          {...movePopover.modalProps}
          triggerRef={menuButtonRef}
          placement='left bottom'
          scope='folder'
          targets={collection.moveFolderOptions.map((folder) => {
            const folderId = String(folder.id);
            return {
              id: folderId,
              name: folder.name,
              subtitle: `${collection.projectCountsByFolderId[folderId] ?? folder.artworkCount ?? 0} Projects`,
            };
          })}
          onAddLibrary={() => selection.openCreateFolderModal(movePopover.modalProps.onSelect)}
        />
      )}
    </AssetCard>
  );
}

const ArtworkCard = memo(ArtworkCardComponent, areArtworkCardPropsEqual);

export default ArtworkCard;
