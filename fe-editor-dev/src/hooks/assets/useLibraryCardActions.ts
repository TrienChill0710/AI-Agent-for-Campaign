'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCreateLibrary } from '@/hooks/library/useCreateLibrary';
import { useDeleteLibrary } from '@/hooks/library/useDeleteLibrary';
import { useDuplicateLibrary } from '@/hooks/library/useDuplicateLibrary';
import { useRenameLibrary } from '@/hooks/library/useRenameLibrary';
import toast from '@/components/system/Toast/Toast';
import type { DuplicateOutcome } from '@/hooks/assets/useDuplicateFeedback';
import type { AssetRemoveOptions } from '@/interfaces/folderTreeAsset.interface';
import { duplicateLibrary } from '@/lib/services/library.service';
import type { AssetType } from '@/types/library.types';

export function useLibraryCardActions(
  type: AssetType,
  libraryHref: (libraryId: number | string) => string,
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { confirm, close } = useConfirmDelete();
  const refresh = () => refreshListOnly(queryClient, 'libraries');

  const create = useCreateLibrary({
    onCreated: (library) => {
      refreshListOnly(queryClient);
      router.push(libraryHref(library.id));
    },
  });
  const rename = useRenameLibrary();
  const duplicate = useDuplicateLibrary({ onDuplicated: refresh });
  const remove = useDeleteLibrary({
    onDeleted: () => {
      refresh();
      close();
    },
  });

  const removeMany = (ids: Array<number | string>, { onRemoved, name }: AssetRemoveOptions = {}) =>
    confirm({
      title: ids.length > 1 ? `Delete ${ids.length} libraries?` : 'Delete this library?',
      description:
        ids.length > 1
          ? deleteCopy('', `${ids.length} selected libraries`)
          : deleteCopy('library', name),
      onConfirm: () => remove.mutateAsync(ids, { onSuccess: onRemoved }).catch(() => undefined),
    });

  return {
    /** Resolves false when the API refused it, so the name field opens again. */
    create: (name: string) =>
      create.mutateAsync({ name, type }).then(
        () => true,
        () => false,
      ),
    /** Resolves false when the API refused it, so the card keeps its rename field open. */
    rename: (id: number | string, name: string) =>
      rename.mutateAsync({ id, name }).then(
        () => true,
        () => false,
      ),
    /** Resolves to the copy, for the card to highlight; rejects when it failed. */
    duplicate: (id: number | string) => duplicate.mutateAsync(id).then((copy) => [copy]),
    duplicateEach: async (ids: Array<number | string>): Promise<DuplicateOutcome> => {
      const results = await Promise.allSettled(ids.map((id) => duplicateLibrary(id)));
      const created = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : [],
      );
      const failed = ids.length - created.length;
      if (created.length) refresh();
      if (!created.length) toast.danger('Duplicate failed. Please try again.');
      else if (failed)
        toast.danger(`Duplicated ${created.length}/${ids.length} libraries. ${failed} failed.`);
      return { created, failed };
    },
    remove: (id: number | string, name?: string) => removeMany([id], { name }),
    removeMany,
  };
}
