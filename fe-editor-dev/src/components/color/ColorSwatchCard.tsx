'use client';

import { useRef, useState } from 'react';
import { ColorPickerModal } from '@/components/editor/panels/ColorPickerModal';
import CardActionsMenu from '@/components/library/CardActionsMenu';
import ChangeThumbnailModal, {
  SWATCH_THUMBNAIL_FILE_RULE,
  type ThumbnailValue,
} from '@/components/library/ChangeThumbnailModal';
import ThumbnailBadge from '@/components/assets/ThumbnailBadge';
import type { CardSelection } from '@/components/assets/AssetCard';
import CardSelectCheckbox from '@/components/library/CardSelectCheckbox';
import MoveToLibraryModal from '@/components/library/MoveToLibraryModal';
import { SWATCH_NAME_MAX_LENGTH } from '@/constants/assets.constant';
import { recentColors } from '@/constants/recentColors.constant';
import { type CardMove, useCardMovePopover } from '@/hooks/assets/useCardMovePopover';
import type { SwatchItem } from '@/interfaces/colorAsset.interface';
import {
  checkerboard,
  PREVIEW_CHECKER,
  SWATCH_CHECKER,
  swatchBackdrop,
  swatchThumbnailColor,
} from '@/utils/swatch.util';

const MENU_TRIGGER = [
  'flex size-8 cursor-pointer items-center justify-center rounded-full',
  'bg-(--background-neutral-light) hover:bg-(--background-neutral-light-hover) aria-expanded:bg-(--background-neutral-light-hover)',
  'text-(--content-neutral-strong) transition outline-none',
  'opacity-0 group-hover:opacity-100 aria-expanded:opacity-100',
  'focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--border-primary-default)',
].join(' ');

const RING_IDLE =
  'inset-ring-1 inset-ring-(--color-black-alpha-100) group-hover:inset-ring-2 group-hover:inset-ring-(--border-primary-default)';
const RING_ACTIVE = 'inset-ring-2 inset-ring-(--border-primary-default)';

interface ColorSwatchCardProps {
  item: SwatchItem;
  isEditing: boolean;
  isActive?: boolean;
  selection?: CardSelection;
  move?: CardMove;
  onSelect: () => void;
  onChange: (patch: Partial<SwatchItem>) => void;
  onDuplicate?: () => void;
  onViewInfo?: () => void;
  onChangeThumbnail?: (value: ThumbnailValue) => unknown;
  isSavingThumbnail?: boolean;
  onDelete?: () => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export default function ColorSwatchCard({
  item,
  isEditing,
  isActive = false,
  selection,
  move,
  onSelect,
  onChange,
  onDuplicate,
  onViewInfo,
  onChangeThumbnail,
  isSavingThumbnail,
  onDelete,
  onMenuOpenChange,
}: ColorSwatchCardProps) {
  const label = item.name;
  const [draftName, setDraftName] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThumbOpen, setIsThumbOpen] = useState(false);
  const discardRef = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const movePopover = useCardMovePopover(move?.onMove, move?.onOpen);
  const isSelecting = selection?.isSelectionMode ?? false;
  const isHighlighted =
    isEditing || isActive || isMenuOpen || movePopover.isOpen || Boolean(selection?.isChecked);

  // US-13Q AC-2.4/2.5: the name is saved on Enter or blur; blank reverts.
  const commitName = () => {
    const discard = discardRef.current;
    discardRef.current = false;
    setDraftName(null);
    if (discard || draftName === null) return;
    const next = draftName.trim().slice(0, SWATCH_NAME_MAX_LENGTH);
    if (next && next !== label) onChange({ name: next });
  };

  const startRename = () => {
    setTimeout(() => {
      nameRef.current?.focus();
      nameRef.current?.select();
    }, 0);
  };

  return (
    <div
      ref={movePopover.triggerRef}
      className='group relative flex w-full flex-col items-center gap-3 px-4 pt-4 pb-3'
    >
      <div className='relative size-28'>
        <button
          type='button'
          onClick={(event) =>
            selection && isSelecting
              ? selection.onCheckedChange(!selection.isChecked, event.shiftKey)
              : onSelect()
          }
          aria-label={`Edit ${item.hex}`}
          className={`absolute top-4 left-4 block size-20 cursor-pointer rounded-full bg-center bg-cover ${isHighlighted ? RING_ACTIVE : RING_IDLE}`}
          style={{ background: swatchBackdrop(item, SWATCH_CHECKER) }}
        />
        {selection && (
          // Shifted out by 4px so the box sits on the circle's corner as in Figma 4913:55569.
          <span className='pointer-events-none absolute -top-1 -right-1 size-full [&_input]:pointer-events-auto'>
            <CardSelectCheckbox
              isSelected={selection.isChecked}
              onChange={selection.onCheckedChange}
              label={label}
            />
          </span>
        )}
        <span className='absolute top-16.5 left-16'>
          <CardActionsMenu
            name={label}
            placement='bottom start'
            triggerClassName={MENU_TRIGGER}
            onOpenChange={(isOpen) => {
              setIsMenuOpen(isOpen);
              onMenuOpenChange?.(isOpen);
            }}
            items={[
              { key: 'rename', label: 'Rename', onAction: startRename },
              { key: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
              { key: 'move', label: 'Move', onAction: move && movePopover.open },
              { key: 'view-information', label: 'View information', onAction: onViewInfo },
              {
                key: 'change-thumbnail',
                label: 'Change thumbnail',
                onAction: onChangeThumbnail && (() => setIsThumbOpen(true)),
              },
              { key: 'delete', label: 'Delete', onAction: onDelete },
            ]}
          />
        </span>
        <ThumbnailBadge
          src={item.thumbnailUrl}
          fallback={
            <span
              className='absolute inset-0'
              style={{ background: swatchBackdrop(item, SWATCH_CHECKER) }}
            />
          }
          className='bottom-0 left-0 w-10'
          backdrop={checkerboard(SWATCH_CHECKER)}
          onEdit={onChangeThumbnail && (() => setIsThumbOpen(true))}
          editLabel={`Edit ${label} thumbnail`}
        />
      </div>

      <span className='inline-grid h-6 max-w-full'>
        <span
          aria-hidden
          className='invisible col-start-1 row-start-1 overflow-hidden whitespace-pre t14-medium'
        >
          {draftName ?? label}
        </span>
        <input
          ref={nameRef}
          // size=1 keeps the input's own intrinsic width out of the way, so the
          // hidden copy above is what sizes the cell.
          size={1}
          value={draftName ?? label}
          title={label}
          maxLength={SWATCH_NAME_MAX_LENGTH}
          onChange={(event) => setDraftName(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              discardRef.current = true;
              event.currentTarget.blur();
            }
          }}
          aria-label={`Name for ${item.hex}`}
          className='col-start-1 row-start-1 w-full truncate border-transparent border-b border-dashed bg-transparent text-center t14-medium text-(--content-neutral-strong) outline-none hover:border-(--content-neutral-medium) focus:border-(--content-neutral-medium)'
        />
      </span>

      {isEditing && (
        <div className='absolute top-31 left-5.5 z-50'>
          <ColorPickerModal
            embedded
            embeddedClassName='flex w-60 flex-col gap-4 rounded-2xl border border-(--border-neutral-medium) bg-(--background-common-surface) p-3 shadow-(--effect-elevation-bottom-200)'
            recentColors={recentColors}
            color={item.hex}
            opacity={item.opacity ?? 100}
            solidOnly
            strictHex
            onColorChange={(hex) => onChange({ fillType: 'solid', hex })}
            onOpacityChange={(opacity) => onChange({ fillType: 'solid', opacity })}
            onClose={onSelect}
          />
        </div>
      )}

      {onChangeThumbnail && (
        <ChangeThumbnailModal
          isOpen={isThumbOpen}
          onClose={() => setIsThumbOpen(false)}
          name={label}
          imageUrl={item.thumbnailUrl}
          crop={item.thumbnailCrop}
          defaultColor={swatchThumbnailColor(item)}
          imageBackdrop={checkerboard(PREVIEW_CHECKER)}
          fileRule={SWATCH_THUMBNAIL_FILE_RULE}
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
    </div>
  );
}
