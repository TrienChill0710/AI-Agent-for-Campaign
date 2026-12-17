'use client';

import { useCallback, useRef, useState } from 'react';
import type { CardSelection } from '@/components/assets/AssetCard';

type MoveTargetId = number | string;

export type AssetBulkSelection<Id extends number | string = number> = ReturnType<
  typeof useAssetBulkSelection<Id>
>;

/**
 * The picks a grid is holding, plus the floating move panel that acts on
 * them. `Id` defaults to `number` (the asset id shape) so every existing
 * caller compiles unchanged; pass `<string>` for callers keyed by string,
 * like artwork's listing.
 */
export function useAssetBulkSelection<Id extends number | string = number>() {
  const [selectedIds, setSelectedIds] = useState<Id[]>([]);
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [moveTargetId, setMoveTargetId] = useState<MoveTargetId | null>(null);
  const anchor = useRef<Id | null>(null);

  const toggle = useCallback((id: Id, next: boolean, range?: Id[]) => {
    const from = range && anchor.current !== null ? range.indexOf(anchor.current) : -1;
    const to = range ? range.indexOf(id) : -1;
    const ids =
      range && from !== -1 && to !== -1
        ? range.slice(Math.min(from, to), Math.max(from, to) + 1)
        : [id];
    if (ids.length === 1) anchor.current = id;
    setSelectedIds((current) =>
      next
        ? [...current, ...ids.filter((selected) => !current.includes(selected))]
        : current.filter((selected) => !ids.includes(selected)),
    );
  }, []);

  const clear = useCallback(() => {
    anchor.current = null;
    setSelectedIds([]);
  }, []);

  const closeMove = useCallback(() => {
    setIsMoveOpen(false);
    setMoveTargetId(null);
  }, []);

  const toggleMove = useCallback(() => {
    setMoveTargetId(null);
    setIsMoveOpen((open) => !open);
  }, []);

  const exit = useCallback(() => {
    clear();
    closeMove();
  }, [clear, closeMove]);

  const isSelectionMode = selectedIds.length > 0;
  const isSelected = (id: Id) => selectedIds.includes(id);

  return {
    selectedIds,
    isSelectionMode,
    isSelected,
    toggle,
    clear,
    exit,
    cardSelection: (id: Id, order?: Id[]): CardSelection => ({
      isChecked: isSelected(id),
      onCheckedChange: (next, isRange) => toggle(id, next, isRange ? order : undefined),
      isSelectionMode,
    }),
    bulkMove: {
      isOpen: isMoveOpen,
      targetId: moveTargetId,
      setTargetId: setMoveTargetId,
      close: closeMove,
      toggle: toggleMove,
    },
  };
}
