'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import { closeActiveCardRename, useCardRename } from '@/hooks/assets/useCardRename';
import CardImage from '@/components/assets/CardImage';
import { useRef, useState } from 'react';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import ChangeThumbnailModal, {
  type ThumbnailCrop,
  type ThumbnailFileRule,
  type ThumbnailPicker,
  type ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import ThumbnailBadge from '@/components/assets/ThumbnailBadge';
import { type CardMove, useCardMovePopover } from '@/hooks/assets/useCardMovePopover';

export interface AssetItem {
  id: number;
  name: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  sourceImageUrl?: string;
  thumbnailCrop?: ThumbnailCrop;
  createdAt?: string;
  updatedAt?: string;
  fit?: 'contain' | 'cover';
}

interface AssetItemCardProps {
  item: AssetItem;
  selection?: CardSelection;
  isActive?: boolean;
  move?: CardMove;
  onMenuOpenChange?: (isOpen: boolean) => void;
  onViewInfo?: () => void;
  onPress?: () => void;
  onDuplicate?: () => void;
  onRename?: (name: string) => unknown;
  onDelete?: () => void;
  onChangeThumbnail?: (value: ThumbnailValue) => unknown;
  isSavingThumbnail?: boolean;
  thumbnailPicker?: ThumbnailPicker;
  thumbnailFileRule?: ThumbnailFileRule;
  onReplace?: (file: File) => Promise<unknown>;
  replaceAccept?: string;
  isBusy?: boolean;
  isFlashing?: boolean;
  scrollOnFlash?: boolean;
}

export default function AssetItemCard({
  item,
  selection,
  isActive = false,
  move,
  onMenuOpenChange,
  onViewInfo,
  onPress = onViewInfo,
  onDuplicate,
  onRename,
  onDelete,
  onChangeThumbnail,
  isSavingThumbnail,
  thumbnailPicker,
  thumbnailFileRule,
  onReplace,
  replaceAccept,
  isBusy = false,
  isFlashing = false,
  scrollOnFlash = false,
}: AssetItemCardProps) {
  const { isEditing, startEditing, rename } = useCardRename(onRename);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThumbOpen, setIsThumbOpen] = useState(false);
  const [isReplacing, setIsReplacing] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const movePopover = useCardMovePopover(move?.onMove, move?.onOpen);
  const isCover = item.fit === 'cover';
  const hasActions = Boolean(
    onRename || onDuplicate || move || onViewInfo || onChangeThumbnail || onReplace || onDelete,
  );

  return (
    <AssetCard
      ref={movePopover.triggerRef}
      name={item.name}
      onPress={onPress}
      selection={selection}
      isHighlighted={isEditing || isMenuOpen}
      isBusy={isBusy || isReplacing}
      isFlashing={isFlashing}
      scrollOnFlash={scrollOnFlash}
    >
      <AssetCardMedia
        aspect='square'
        isSelected={movePopover.isOpen || selection?.isChecked || isActive}
        className={isCover ? '' : 'bg-(--background-common-surface) p-3'}
      >
        <div className={`relative h-full w-full overflow-hidden ${isCover ? '' : 'rounded-xl'}`}>
          {item.imageUrl &&
            (isFontUrl(item.imageUrl) ? (
              <FontSample url={item.imageUrl} scale={0.5} />
            ) : (
              <CardImage
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes='153px'
                className={isCover ? 'object-cover' : 'object-contain'}
              />
            ))}
        </div>
        <ThumbnailBadge
          src={item.thumbnailUrl}
          className='bottom-2 left-2 w-10'
          onEdit={onChangeThumbnail && (() => setIsThumbOpen(true))}
          editLabel={`Edit ${item.name} thumbnail`}
        />
      </AssetCardMedia>

      <AssetCardFooter
        rename={rename}
        menu={
          hasActions && (
            <CardActionsMenu
              onOpenChange={(isOpen) => {
                setIsMenuOpen(isOpen);
                if (isOpen) closeActiveCardRename();
                onMenuOpenChange?.(isOpen);
              }}
              name={item.name}
              items={[
                { key: 'rename', label: 'Rename', onAction: onRename && startEditing },
                { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
                { key: 'move', label: 'Move', onAction: move && movePopover.open },
                { key: 'view-information', label: 'View information', onAction: onViewInfo },
                {
                  key: 'change-thumbnail',
                  label: 'Change thumbnail',
                  onAction: onChangeThumbnail && (() => setIsThumbOpen(true)),
                },
                {
                  key: 'replace',
                  label: 'Replace',
                  onAction: onReplace && (() => replaceInputRef.current?.click()),
                },
                { key: 'delete', label: 'Delete', onAction: onDelete },
              ]}
            />
          )
        }
      />

      {onReplace && (
        <input
          ref={replaceInputRef}
          type='file'
          hidden
          accept={replaceAccept}
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            setIsReplacing(true);
            try {
              await onReplace(file);
            } finally {
              setIsReplacing(false);
            }
          }}
        />
      )}

      {onChangeThumbnail && (
        <ChangeThumbnailModal
          isOpen={isThumbOpen}
          onClose={() => setIsThumbOpen(false)}
          name={item.name}
          imageUrl={item.thumbnailUrl ?? item.sourceImageUrl ?? item.imageUrl}
          picker={thumbnailPicker}
          fileRule={thumbnailFileRule}
          crop={item.thumbnailCrop}
          isSaving={isSavingThumbnail}
          onSave={async (value) => {
            if ((await onChangeThumbnail(value)) !== false) setIsThumbOpen(false);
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
