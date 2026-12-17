'use client';

import { useQueryClient } from '@tanstack/react-query';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCreateCollection } from '@/hooks/collection/useCreateCollection';
import { useDeleteCollection } from '@/hooks/collection/useDeleteCollection';
import { useDuplicateCollection } from '@/hooks/collection/useDuplicateCollection';
import { useRenameCollection } from '@/hooks/collection/useRenameCollection';
import type { AssetRemoveOptions } from '@/interfaces/folderTreeAsset.interface';
import toast from '@/components/system/Toast/Toast';
import type { DuplicateOutcome } from '@/hooks/assets/useDuplicateFeedback';
import { duplicateCollection } from '@/lib/services/collection.service';

export function useCollectionCardActions(libraryId: number | string) {
  const queryClient = useQueryClient();
  const { confirm, close } = useConfirmDelete();
  const refresh = () => refreshListOnly(queryClient, 'collections');

  const create = useCreateCollection({ libraryId, onCreated: refresh });
  const rename = useRenameCollection({ libraryId });
  const duplicate = useDuplicateCollection({ libraryId, onDuplicated: refresh });
  const remove = useDeleteCollection({
    libraryId,
    onDeleted: () => {
      refresh();
      close();
    },
  });

  return {
    create: (name: string) => create.mutate({ name }),
    /** Resolves false when the API refused it, so the card keeps its rename field open. */
    rename: (id: number | string, name: string) =>
      rename.mutateAsync({ id, name }).then(
        () => true,
        () => false,
      ),
    /** Resolves to the copies, for the cards to highlight; rejects when it failed. */
    duplicate: (ids: Array<number | string>) => duplicate.mutateAsync(ids),
    duplicateEach: async (
      ids: Array<number | string>,
      noun = 'collections',
    ): Promise<DuplicateOutcome> => {
      const results = await Promise.allSettled(ids.map((id) => duplicateCollection(libraryId, id)));
      const created = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : [],
      );
      const failed = ids.length - created.length;
      if (created.length) refresh();
      if (!created.length) toast.danger('Duplicate failed. Please try again.');
      else if (failed)
        toast.danger(`Duplicated ${created.length}/${ids.length} ${noun}. ${failed} failed.`);
      return { created, failed };
    },
    remove: (ids: Array<number | string>, { onRemoved, name }: AssetRemoveOptions = {}) =>
      confirm({
        title: ids.length > 1 ? `Delete ${ids.length} collections?` : 'Delete this collection?',
        description:
          ids.length > 1
            ? deleteCopy('', `${ids.length} selected collections`)
            : deleteCopy('collection', name),
        onConfirm: () => remove.mutateAsync(ids, { onSuccess: onRemoved }).catch(() => undefined),
      }),
  };
}
