'use client';

import AssetItemCard from '@/components/assets/AssetItemCard';
import type { ThumbnailPicker, ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { type ClipartItem, useClipartStore } from '@/stores/clipartStore';
import AssetGrid from '@/components/assets/AssetGrid';

interface AllClipartGridProps {
  cliparts: ClipartItem[];
  isPanelOpen?: boolean;
  selectedIds?: number[];
  onToggleSelect?: (id: number, next: boolean, range?: number[]) => void;
  onViewInfo?: (item: ClipartItem) => void;
  onRename?: (item: ClipartItem, name: string) => void;
  onDuplicate?: (item: ClipartItem) => void;
  onDelete?: (item: ClipartItem) => void;
  onChangeThumbnail?: (item: ClipartItem, value: ThumbnailValue) => Promise<boolean>;
  isSavingThumbnail?: boolean;
  thumbnailPicker?: ThumbnailPicker;
  onReplace?: (item: ClipartItem, file: File) => Promise<unknown>;
  replaceAccept?: string;
  isBusy?: (id: number) => boolean;
  isFlashing?: (id: number) => boolean;
  isFirstCopy?: (id: number) => boolean;
  onMenuOpenChange?: (isOpen: boolean) => void;
  moveTargets?: MoveTarget[];
  /** Called as a card's Move opens, so the targets load only then. */
  onMoveOpen?: () => void;
  onMove?: (id: number, targetId: number | string) => Promise<boolean>;
  isMoving?: boolean;
}

export default function AllClipartGrid({
  cliparts,
  isPanelOpen = false,
  selectedIds = [],
  onToggleSelect,
  onViewInfo,
  onRename,
  onDuplicate,
  onDelete,
  onChangeThumbnail,
  isSavingThumbnail,
  thumbnailPicker,
  onReplace,
  replaceAccept,
  isBusy,
  isFlashing,
  isFirstCopy,
  onMenuOpenChange,
  moveTargets,
  onMoveOpen,
  onMove,
  isMoving,
}: AllClipartGridProps) {
  // The clipart screens share one info panel, driven by this store.
  const selection = useClipartStore((s) => s.selection);

  return (
    <AssetGrid columns='item'>
      {cliparts.map((item) => (
        <AssetItemCard
          key={item.id}
          item={{
            id: item.id,
            name: item.name,
            imageUrl: item.img,
            sourceImageUrl: item.sourceImg,
            // A clipart with no thumbnail of its own stands in with its picture.
            thumbnailUrl: item.thumbnailImg ?? item.img,
            thumbnailCrop: item.thumbnailCrop,
          }}
          isActive={isPanelOpen && selection.type === 'clipart' && selection.id === item.id}
          selection={
            onToggleSelect && {
              isChecked: selectedIds.includes(item.id),
              onCheckedChange: (next, isRange) =>
                onToggleSelect(
                  item.id,
                  next,
                  isRange ? cliparts.map((entry) => entry.id) : undefined,
                ),
              isSelectionMode: selectedIds.length > 0,
            }
          }
          move={
            onMove && {
              targets: moveTargets ?? [],
              scope: 'collection' as const,
              isMoving,
              onMove: (targetId) => onMove(item.id, targetId),
              onOpen: onMoveOpen,
            }
          }
          onMenuOpenChange={onMenuOpenChange}
          onViewInfo={onViewInfo && (() => onViewInfo(item))}
          onRename={onRename && ((name) => onRename(item, name))}
          onDuplicate={onDuplicate && (() => onDuplicate(item))}
          onDelete={onDelete && (() => onDelete(item))}
          onChangeThumbnail={onChangeThumbnail && ((value) => onChangeThumbnail(item, value))}
          isSavingThumbnail={isSavingThumbnail}
          thumbnailPicker={thumbnailPicker}
          onReplace={onReplace && ((file) => onReplace(item, file))}
          replaceAccept={replaceAccept}
          isBusy={isBusy?.(item.id)}
          isFlashing={isFlashing?.(item.id)}
          scrollOnFlash={isFirstCopy?.(item.id)}
        />
      ))}
    </AssetGrid>
  );
}
