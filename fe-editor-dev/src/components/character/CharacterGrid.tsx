'use client';

import { type ReactNode, useState } from 'react';
import CharacterCard from '@/components/character/CharacterCard';
import type { MoveTarget } from '@/components/library/MoveToLibraryPanel';
import type { CharacterActions } from '@/hooks/character/useCharacterActions';
import type { CharacterSelection } from '@/hooks/character/useCharacterSelection';
import type { FlashItems } from '@/hooks/character/useFlashItems';
import type { CharacterItem } from '@/types/character.types';
import AssetGrid from '@/components/assets/AssetGrid';

interface CharacterGridProps {
  items: CharacterItem[];
  leading?: ReactNode;
  actions: CharacterActions;
  selection: CharacterSelection;
  copies: FlashItems;
  moveTargets: MoveTarget[];
  /** Called as a card's Move opens, for views that read the targets only then. */
  onMoveOpen?: () => void;
  isActive: (id: number) => boolean;
  onViewInfo: (item: CharacterItem) => void;
  /** Where a folder card leads. */
  folderHref?: (item: CharacterItem) => string;
  /** What clicking a character does right now, if anything. */
  onCharacterPress: (item: CharacterItem) => (() => void) | undefined;
  /** The first tick opens multiselect, which closes the info panel (US-13F). */
  onSelectionStart?: () => void;
  /** Inside a folder there are only characters, sized like the other item screens. */
  columns?: 'card' | 'item';
}

export default function CharacterGrid({
  items,
  leading,
  actions,
  selection,
  copies,
  moveTargets,
  onMoveOpen,
  isActive,
  onViewInfo,
  folderHref,
  onCharacterPress,
  onSelectionStart,
  columns = 'card',
}: CharacterGridProps) {
  const [busyIds, setBusyIds] = useState<number[]>([]);

  const duplicate = async (item: CharacterItem) => {
    setBusyIds([item.id]);
    try {
      copies.flash((await actions.duplicate([item])) ?? []);
    } finally {
      setBusyIds([]);
    }
  };

  return (
    <AssetGrid columns={columns}>
      {leading}
      {items.map((item) => (
        <CharacterCard
          key={item.id}
          item={item}
          href={item.kind === 'folder' ? folderHref?.(item) : undefined}
          onPress={item.kind === 'folder' ? undefined : onCharacterPress(item)}
          selection={{
            isChecked: selection.isSelected(item.id),
            onCheckedChange: (next) => {
              if (!selection.isSelectionMode) onSelectionStart?.();
              selection.toggle(item.id, next);
            },
            isSelectionMode: selection.isSelectionMode,
          }}
          isActive={isActive(item.id)}
          flash={
            copies.isFlashing(item.id)
              ? copies.isFirst(item.id)
                ? 'pulse-and-scroll'
                : 'pulse'
              : undefined
          }
          move={{
            targets: moveTargets,
            onOpen: onMoveOpen,
            scope: 'folder',
            isMoving: actions.isPending,
            onMove: (targetId) => actions.move([item], selection.resolveTarget(targetId)),
          }}
          onMenuOpenChange={(isOpen) => isOpen && selection.exit()}
          onViewInfo={() => onViewInfo(item)}
          onDuplicate={() => void duplicate(item)}
          isBusy={busyIds.includes(item.id) || selection.isDuplicatingItem(item.id)}
          onRename={(name) => actions.rename(item, name)}
          onDelete={() => actions.remove([item])}
        />
      ))}
    </AssetGrid>
  );
}
