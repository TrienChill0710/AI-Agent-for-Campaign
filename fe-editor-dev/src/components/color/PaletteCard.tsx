'use client';

import { closeActiveCardRename, useCardRename } from '@/hooks/assets/useCardRename';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import PaletteStripes, { PALETTE_BADGE } from '@/components/color/PaletteStripes';
import ThumbnailBadge from '@/components/assets/ThumbnailBadge';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import { type CardMove, useCardMovePopover } from '@/hooks/assets/useCardMovePopover';
import { usePaletteStripesUrl } from '@/hooks/color/usePaletteStripesUrl';
import ChangeThumbnailModal, {
  type ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import type { PaletteItem } from '@/interfaces/colorAsset.interface';
import { withCount } from '@/utils/assetSearch.util';

interface PaletteCardProps {
  item: PaletteItem;
  href: string;
  selection?: CardSelection;
  /** Its details are open in the info panel. */
  isActive?: boolean;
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
  /** Resolves false to keep the editor open, e.g. when the upload failed. */
  onChangeThumbnail?: (value: ThumbnailValue) => Promise<boolean>;
  isSavingThumbnail?: boolean;
}

export default function PaletteCard({
  item,
  href,
  selection,
  isActive = false,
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
  onChangeThumbnail,
  isSavingThumbnail,
}: PaletteCardProps) {
  const router = useRouter();
  const { isEditing, startEditing, rename } = useCardRename(onRename);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThumbOpen, setIsThumbOpen] = useState(false);
  const stripesUrl = usePaletteStripesUrl(
    item.colors,
    item.name,
    isThumbOpen && !item.thumbnailUrl,
  );
  const movePopover = useCardMovePopover(move?.onMove, move?.onOpen);
  const isSelected = movePopover.isOpen || selection?.isChecked || isActive;

  return (
    <AssetCard
      isBusy={isBusy}
      isFlashing={isFlashing}
      scrollOnFlash={scrollOnFlash}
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
        aspect='square'
        // The hairline is a ring, not a border: Figma draws its stroke outside
        // the 202 box, and a CSS border would eat 1px off each side and shrink
        // the stripes inside.
        isFramed={false}
        className={`rounded-2xl bg-(--background-common-canvas) inset-ring-1 inset-ring-(--border-neutral-light) ${
          isSelected ? 'outline-2 outline-(--border-primary-default)' : ''
        }`}
      >
        <PaletteStripes colors={item.colors} />
        <ThumbnailBadge
          src={item.thumbnailUrl}
          fallback={<PaletteStripes colors={item.colors} size={PALETTE_BADGE} />}
          className='bottom-4.5 left-4.5 w-10'
          onEdit={onChangeThumbnail && (() => setIsThumbOpen(true))}
          editLabel={`Edit ${item.name} thumbnail`}
        />
      </AssetCardMedia>

      <AssetCardFooter
        subtitle={withCount(item.itemsCount ?? item.colors.length, 'color')}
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
              ...(onChangeThumbnail
                ? [
                    {
                      key: 'change-thumbnail',
                      label: 'Change thumbnail',
                      onAction: () => setIsThumbOpen(true),
                    },
                  ]
                : []),
              { key: 'delete', label: 'Delete', onAction: onDelete },
            ]}
          />
        }
      />

      {onChangeThumbnail && (
        <ChangeThumbnailModal
          isOpen={isThumbOpen}
          onClose={() => setIsThumbOpen(false)}
          name={item.name}
          imageUrl={item.thumbnailUrl ?? stripesUrl}
          crop={item.thumbnailCrop}
          isSaving={isSavingThumbnail}
          onSave={async (value) => {
            if (await onChangeThumbnail(value)) setIsThumbOpen(false);
          }}
        />
      )}

      <MoveToLibraryModal
        {...movePopover.modalProps}
        targets={move?.targets ?? []}
        isMoving={move?.isMoving}
        scope={move?.scope}
      />
    </AssetCard>
  );
}
