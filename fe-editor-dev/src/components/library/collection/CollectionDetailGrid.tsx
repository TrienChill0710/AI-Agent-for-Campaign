'use client';

import AssetCollectionCard from '@/components/assets/AssetCollectionCard';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import { routesConstant } from '@/constants/router.constant';
import { useClipartStore } from '@/stores/clipartStore';
import type { CollectionRecord } from '@/types/library.types';
import { mediaUrls } from '@/utils/libraryAsset.util';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import AssetGrid from '@/components/assets/AssetGrid';
import { withCount } from '@/utils/assetSearch.util';

interface CollectionDetailGridProps {
  isPanelOpen?: boolean;
  onMove?: (id: number, targetId: number | string) => Promise<boolean>;
  isMoving?: boolean;
  libraryId: string;
  collections: CollectionRecord[];
  onViewInfo?: () => void;
  selectedIds?: number[];
  onToggleSelect?: (id: number, next: boolean, range?: number[]) => void;
  onRename?: (collection: CollectionRecord, name: string) => unknown;
  onDuplicate?: (collection: CollectionRecord) => void;
  onDelete?: (collection: CollectionRecord) => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
  moveTargets?: MoveTarget[];
  onMoveOpen?: () => void;
  isBusy?: (id: number) => boolean;
  isFlashing?: (id: number) => boolean;
  isFirstCopy?: (id: number) => boolean;
}

export default function CollectionDetailGrid({
  isPanelOpen = false,
  onMove,
  isMoving,
  libraryId,
  collections,
  onViewInfo,
  selectedIds = [],
  onToggleSelect,
  onRename,
  onDuplicate,
  onDelete,
  onMenuOpenChange,
  moveTargets,
  onMoveOpen,
  isBusy,
  isFlashing,
  isFirstCopy,
}: CollectionDetailGridProps) {
  // The clipart screens share one info panel, driven by this store.
  const storeSelection = useClipartStore((s) => s.selection);
  const setStoreSelection = useClipartStore((s) => s.setSelection);

  return (
    <AssetGrid columns='card'>
      {collections.map((collection) => (
        <AssetCollectionCard
          key={collection.id}
          isInfoOpen={isPanelOpen}
          isBusy={isBusy?.(collection.id)}
          isFlashing={isFlashing?.(collection.id)}
          scrollOnFlash={isFirstCopy?.(collection.id)}
          item={{
            id: collection.id,
            name: collection.name,
            countLabel: withCount(collection.itemsCount ?? 0, 'clipart'),
            previews: mediaUrls(collection.previewItems),
            thumbnail: collection.thumbnailMedia?.fileUrl,
            thumbnailCrop: cropFromRecord(collection),
          }}
          href={routesConstant.collectionDetail(libraryId, collection.id)}
          selection={
            onToggleSelect && {
              isChecked: selectedIds.includes(collection.id),
              onCheckedChange: (next, isRange) =>
                onToggleSelect(
                  collection.id,
                  next,
                  isRange ? collections.map((entry) => entry.id) : undefined,
                ),
              isSelectionMode: selectedIds.length > 0,
            }
          }
          isActive={
            isPanelOpen &&
            storeSelection.type === 'collection' &&
            storeSelection.id === collection.id
          }
          thumbnailPicker={{
            noun: 'clipart',
            collectionName: collection.name,
            source: { type: 'clipart', libraryId, collectionId: collection.id },
          }}
          move={
            onMove && {
              targets: moveTargets ?? [],
              scope: 'library' as const,
              isMoving,
              onMove: (targetId) => onMove(collection.id, targetId),
              onOpen: onMoveOpen,
            }
          }
          onMenuOpenChange={onMenuOpenChange}
          onViewInfo={() => {
            setStoreSelection({
              type: 'collection',
              id: collection.id,
              collectionId: collection.id,
              libraryId: Number(libraryId),
            });
            onViewInfo?.();
          }}
          onRename={onRename ? (name) => onRename(collection, name) : undefined}
          onDuplicate={onDuplicate ? () => onDuplicate(collection) : undefined}
          onDelete={onDelete ? () => onDelete(collection) : undefined}
        />
      ))}
    </AssetGrid>
  );
}
