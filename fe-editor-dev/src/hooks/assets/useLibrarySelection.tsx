'use client';

import MultiSelectToolbar from '@/components/library/MultiSelectToolbar';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';
import type { useDuplicateFeedback } from '@/hooks/assets/useDuplicateFeedback';
import type { useLibraryCardActions } from '@/hooks/assets/useLibraryCardActions';

export function useLibrarySelection(
  actions: ReturnType<typeof useLibraryCardActions>,
  copies: ReturnType<typeof useDuplicateFeedback>,
  order: number[],
) {
  const selection = useAssetBulkSelection();

  const duplicate = async () => {
    const ids = selection.selectedIds;
    const { created } = await copies.run(ids, () => actions.duplicateEach(ids));
    if (created.length) selection.exit();
  };

  return {
    isSelectionMode: selection.isSelectionMode,
    cardSelection: (id: number) => selection.cardSelection(id, order),
    clear: selection.clear,
    footer: selection.isSelectionMode && (
      <MultiSelectToolbar
        count={selection.selectedIds.length}
        onClear={selection.exit}
        isDisabled={copies.isRunning}
        onDuplicate={duplicate}
        onDelete={() => actions.removeMany(selection.selectedIds, { onRemoved: selection.exit })}
      />
    ),
  };
}
