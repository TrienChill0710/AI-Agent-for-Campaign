'use client';

import { closeActiveCardRename, useCardRename } from '@/hooks/assets/useCardRename';
import { ImageOff } from 'lucide-react';
import CardImage from '@/components/assets/CardImage';
import { useEffect, useState } from 'react';
import LibraryFolder from '@/components/assets/LibraryFolder';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import { type CardMove, useCardMovePopover } from '@/hooks/assets/useCardMovePopover';
import type { CharacterItem } from '@/types/character.types';
import { withCount } from '@/utils/assetSearch.util';

interface CharacterCardProps {
  item: CharacterItem;
  href?: string;
  onPress?: () => void;
  selection?: CardSelection;
  isActive?: boolean;
  flash?: 'pulse' | 'pulse-and-scroll';
  isBusy?: boolean;
  move?: CardMove;
  onMenuOpenChange?: (isOpen: boolean) => void;
  onViewInfo?: () => void;
  onDuplicate?: () => void;
  onRename?: (name: string) => unknown;
  onDelete?: () => void;
}

export default function CharacterCard({
  item,
  href,
  onPress,
  selection,
  isActive = false,
  flash,
  isBusy = false,
  move,
  onMenuOpenChange,
  onViewInfo,
  onDuplicate,
  onRename,
  onDelete,
}: CharacterCardProps) {
  const isFolder = item.kind === 'folder';
  const { isEditing, startEditing, rename } = useCardRename(onRename);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasImageError, setHasImageError] = useState(false);
  const movePopover = useCardMovePopover(move?.onMove, move?.onOpen);
  const { triggerRef } = movePopover;
  const showImage = Boolean(item.imageUrl) && !hasImageError;
  const folderPreviews = item.previews ?? (item.imageUrl ? [item.imageUrl] : []);

  useEffect(() => {
    if (flash === 'pulse-and-scroll') {
      triggerRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
  }, [flash, triggerRef]);

  return (
    <AssetCard
      ref={triggerRef}
      name={item.name}
      href={href}
      onPress={onPress}
      selection={isFolder ? undefined : selection}
      isHighlighted={isEditing || isMenuOpen}
      shape={isFolder ? 'folder' : 'tile'}
      className={`${flash ? 'animate-pulse' : ''} ${isBusy ? 'pointer-events-none opacity-50' : ''}`}
    >
      {isFolder ? (
        <AssetCardMedia aspect='square' isFramed={false}>
          <div className='absolute right-0 bottom-0 left-0 aspect-216/179'>
            <LibraryFolder previews={folderPreviews} fit='cover' unoptimized />
          </div>
        </AssetCardMedia>
      ) : (
        <AssetCardMedia
          aspect='square'
          isSelected={movePopover.isOpen || isActive || selection?.isChecked || Boolean(flash)}
          className='flex items-center justify-center bg-(--background-neutral-light)'
        >
          {showImage ? (
            <div className='relative h-full w-full'>
              <CardImage
                src={item.imageUrl as string}
                alt={item.name}
                fill
                sizes='202px'
                unoptimized
                onError={() => setHasImageError(true)}
                className='object-cover'
              />
            </div>
          ) : (
            <ImageOff size={32} className='text-(--content-neutral-light)' aria-hidden />
          )}
        </AssetCardMedia>
      )}

      <AssetCardFooter
        subtitle={isFolder ? withCount(item.artworkCount ?? 0, 'item') : undefined}
        rename={rename}
        menu={
          <CardActionsMenu
            onOpenChange={(isOpen) => {
              setIsMenuOpen(isOpen);
              if (isOpen) closeActiveCardRename();
              onMenuOpenChange?.(isOpen);
            }}
            name={item.name}
            items={
              isFolder
                ? [
                    { key: 'rename', label: 'Rename', onAction: startEditing },
                    { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
                    { key: 'delete', label: 'Delete', onAction: onDelete },
                  ]
                : [
                    { key: 'rename', label: 'Rename', onAction: startEditing },
                    { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
                    { key: 'move', label: 'Move', onAction: move && movePopover.open },
                    { key: 'view-information', label: 'View information', onAction: onViewInfo },
                    { key: 'delete', label: 'Delete', onAction: onDelete },
                  ]
            }
          />
        }
      />

      <MoveToLibraryModal
        {...movePopover.modalProps}
        targets={move?.targets ?? []}
        isMoving={move?.isMoving}
        scope={move?.scope}
      />
    </AssetCard>
  );
}
