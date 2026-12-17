'use client';

import { useMemo, useState } from 'react';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import type { useCharacterActions } from '@/hooks/character/useCharacterActions';
import type { CharacterItem } from '@/types/character.types';

interface UseCharacterSelectionOptions {
  items: CharacterItem[];
  actions: ReturnType<typeof useCharacterActions>;
  resolveTarget: (targetId: number | string) => number | null;
  onDuplicated?: (ids: number[]) => void;
}

export type CharacterSelection = ReturnType<typeof useCharacterSelection>;

export function useCharacterSelection({
  items,
  actions,
  resolveTarget,
  onDuplicated,
}: UseCharacterSelectionOptions) {
  const selection = useAssetBulkSelection();
  const [duplicatingIds, setDuplicatingIds] = useState<number[]>([]);

  const selectedItems = useMemo(
    () =>
      items.filter((item) => item.kind === 'artwork' && selection.selectedIds.includes(item.id)),
    [items, selection.selectedIds],
  );

  return {
    ...selection,
    resolveTarget,
    duplicateSelected: async () => {
      setDuplicatingIds(selectedItems.map((item) => item.id));
      const copies = await actions.duplicate(selectedItems).finally(() => setDuplicatingIds([]));
      if (!copies) return;
      selection.exit();
      onDuplicated?.(copies);
    },
    isDuplicating: duplicatingIds.length > 0,
    isDuplicatingItem: (id: number) => duplicatingIds.includes(id),
    removeSelected: () => actions.remove(selectedItems, selection.exit),
    /** Resolves true once the move landed; the footer then leaves the selection. */
    moveSelected: (targetId: number | string) =>
      actions.move(selectedItems, resolveTarget(targetId)),
  };
}
