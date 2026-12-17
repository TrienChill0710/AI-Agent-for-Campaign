'use client';

import { closeActiveCardRename, useCardRename } from '@/hooks/assets/useCardRename';
import { useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import ChangeThumbnailModal, {
  type ThumbnailCrop,
  type ThumbnailPicker,
} from '@/components/library/ChangeThumbnailModal';
import CollectionFolder from '@/components/assets/CollectionFolder';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import { type CardMove, useCardMovePopover } from '@/hooks/assets/useCardMovePopover';
import { useChangeCollectionThumbnail } from '@/hooks/collection/useChangeCollectionThumbnail';
import type { TagRecord } from '@/types/library.types';

export interface AssetCollectionItem {
  id: number;
  name: string;
  countLabel: string;
  itemCount?: number;
  tags?: TagRecord[];
  createdAt?: string;
  updatedAt?: string;
  previews?: string[];
  thumbnail?: string;
  thumbnailCrop?: ThumbnailCrop;
  fit?: 'contain' | 'cover';
}

interface AssetCollectionCardProps {
  item: AssetCollectionItem;
  href: string;
  selection?: CardSelection;
  /** Its details are open in the info panel. */
  isActive?: boolean;
  preview?: (editThumbnail: () => void) => ReactNode;
  move?: CardMove;
  onMenuOpenChange?: (isOpen: boolean) => void;
  onViewInfo?: () => void;
  /** With the info panel open, a click on the card shows it there instead of opening it. */
  isInfoOpen?: boolean;
  onDuplicate?: () => void;
  onRename?: (name: string) => unknown;
  /** Dimmed and inert while a copy of it is being made. */
  isBusy?: boolean;
  /** Pulses briefly as a fresh copy; the first copy also scrolls into view. */
  isFlashing?: boolean;
  scrollOnFlash?: boolean;
  onDelete?: () => void;
  thumbnailPicker?: ThumbnailPicker;
}

export default function AssetCollectionCard({
  item,
  href,
  selection,
  isActive = false,
  preview,
  move,
  onMenuOpenChange,
  onViewInfo,
  isInfoOpen = false,
  onDuplicate,
  onRename,
  isBusy = false,
  isFlashing = false,
  scrollOnFlash = false,
  onDelete,
  thumbnailPicker,
}: AssetCollectionCardProps) {
  const { isEditing, startEditing, rename } = useCardRename(onRename);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThumbOpen, setIsThumbOpen] = useState(false);
  const movePopover = useCardMovePopover(move?.onMove, move?.onOpen);
  const router = useRouter();
  const openThumbnail = () => setIsThumbOpen(true);
  // Its own thumbnail, else its first item's as the collection list reports it.
  const shownThumbnail = item.thumbnail ?? item.previews?.[0];
  const { changeThumbnail, isSavingThumbnail } = useChangeCollectionThumbnail({
    libraryId: thumbnailPicker?.source?.libraryId ?? 0,
  });

  return (
    <AssetCard
      isBusy={isBusy}
      isFlashing={isFlashing}
      scrollOnFlash={scrollOnFlash}
      dropCollectionId={item.id}
      ref={movePopover.triggerRef}
      name={item.name}
      href={isInfoOpen ? undefined : href}
      onPress={isInfoOpen ? onViewInfo : undefined}
      onDoubleClick={
        isInfoOpen && !selection?.isSelectionMode ? () => router.push(href) : undefined
      }
      selection={selection}
      isHighlighted={isEditing || isMenuOpen}
    >
      <AssetCardMedia
        aspect='collection'
        isFramed={false}
        className={`rounded-2xl ${
          movePopover.isOpen || selection?.isChecked || isActive
            ? 'outline-2 outline-(--border-primary-default)'
            : ''
        }`}
      >
        {preview ? (
          preview(openThumbnail)
        ) : (
          <CollectionFolder
            images={item.previews ?? []}
            thumbnail={shownThumbnail}
            thumbnailIndex={item.thumbnail ? -1 : 0}
            fit={item.fit}
            onEditThumbnail={openThumbnail}
          />
        )}
      </AssetCardMedia>

      <AssetCardFooter
        subtitle={item.countLabel}
        rename={rename}
        menu={
          <CardActionsMenu
            onOpenChange={(isOpen) => {
              setIsMenuOpen(isOpen);
              if (isOpen) closeActiveCardRename();
              onMenuOpenChange?.(isOpen);
            }}
            name={item.name}
            items={[
              { key: 'rename', label: 'Rename', onAction: startEditing },
              { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
              { key: 'move', label: 'Move', onAction: move && movePopover.open },
              { key: 'view-information', label: 'View information', onAction: onViewInfo },
              {
                key: 'change-thumbnail',
                label: 'Change thumbnail',
                onAction: openThumbnail,
              },
              { key: 'delete', label: 'Delete', onAction: onDelete },
            ]}
          />
        }
      />

      <ChangeThumbnailModal
        isOpen={isThumbOpen}
        onClose={() => setIsThumbOpen(false)}
        name={item.name}
        imageUrl={shownThumbnail}
        picker={thumbnailPicker}
        crop={item.thumbnailCrop}
        isSaving={isSavingThumbnail}
        onSave={async (value) => {
          if (await changeThumbnail(item.id, value)) setIsThumbOpen(false);
        }}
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
