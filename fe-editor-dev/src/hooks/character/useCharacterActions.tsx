'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { TagsSectionProps } from '@/components/common/TagsSection';
import toast from '@/components/system/Toast/Toast';
import { duplicatedMessage } from '@/utils/duplicate.utils';
import { CHARACTER_TOAST } from '@/constants/character.constant';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import {
  CHARACTER_QUERY_KEY,
  invalidateCharacterSurfaces,
} from '@/hooks/character/invalidateCharacterSurfaces';
import {
  patchCharacterEntry,
  patchCharacterTags,
  removeCharacterEntries,
} from '@/hooks/character/patchCharacterLists';
import { characterFolderQueryKey } from '@/hooks/character/useCharacterFolder';
import { useCharacterTagRefresh } from '@/hooks/character/useCharacterTagRefresh';
import { useDeleteTag } from '@/hooks/tag/useDeleteTag';
import { TAG_LIST_QUERY_KEY } from '@/hooks/tag/useTagList';
import {
  createCharacterFolder,
  deleteCharacterFolders,
  deleteCharacters,
  duplicateCharacterFolder,
  duplicateCharacters,
  moveCharactersToFolder,
  removeCharactersFromFolder,
  renameCharacterFolder,
  setCharacterFolderTags,
  setCharacterTags,
  updateCharacter,
} from '@/lib/services/character.service';
import type {
  CharacterFolderRecord,
  CharacterItem,
  CharacterListEntry,
  CharacterRunCopy,
} from '@/types/character.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { toCharacterItem } from '@/utils/character.util';

const recordIds = (items: CharacterItem[], kind: CharacterItem['kind']) =>
  items.filter((item) => item.kind === kind).map((item) => item.recordId);

export type CharacterActions = ReturnType<typeof useCharacterActions>;

export function useCharacterActions() {
  const queryClient = useQueryClient();
  const { confirm, close } = useConfirmDelete();
  const deleteTagMutation = useDeleteTag();
  useCharacterTagRefresh();

  const [pendingCount, setPendingCount] = useState(0);

  /** `onDone` updates the loaded lists itself; without it the lists on screen are read again. */
  const run = async <T,>(
    task: () => Promise<T>,
    { error, success }: CharacterRunCopy = {},
    onDone?: (result: T) => void,
  ) => {
    setPendingCount((count) => count + 1);
    try {
      const result = await task();
      if (onDone) onDone(result);
      else await invalidateCharacterSurfaces(queryClient);
      if (success) toast.success(...success);
      return true;
    } catch (cause) {
      toast.danger(error ?? apiErrorMessage(cause, 'Something went wrong. Please try again.'));
      return false;
    } finally {
      setPendingCount((count) => count - 1);
    }
  };

  const createFolder = async (name: string) => {
    let created: CharacterFolderRecord | undefined;
    const isDone = await run(
      async () => {
        created = await createCharacterFolder(name);
        return created;
      },
      {},
      (folder) => {
        queryClient.invalidateQueries({ queryKey: [CHARACTER_QUERY_KEY], refetchType: 'none' });
        // The new folder is opened straight away; its details, and that it is empty, are known.
        queryClient.setQueryData(characterFolderQueryKey(folder.id), folder);
      },
    );
    return isDone ? created : undefined;
  };

  const rename = (item: CharacterItem, name: string) =>
    run(
      (): Promise<CharacterListEntry> =>
        item.kind === 'folder'
          ? renameCharacterFolder(item.recordId, name)
          : updateCharacter(item.recordId, { name }),
      { error: CHARACTER_TOAST.renameFailed },
      (updated) => patchCharacterEntry(queryClient, updated),
    );

  /** Resolves to the grid ids of the copies, or `null` when the request failed. */
  const duplicate = async (items: CharacterItem[]) => {
    const folders = recordIds(items, 'folder');
    const characters = recordIds(items, 'artwork');
    const copies: number[] = [];
    const isDone = await run(
      async () => {
        const [folderCopies, characterCopies] = await Promise.all([
          Promise.all(folders.map((id) => duplicateCharacterFolder(id))),
          characters.length ? duplicateCharacters(characters) : [],
        ]);
        copies.push(
          ...folderCopies.map((folder) => toCharacterItem(folder).id),
          ...characterCopies.map((character) => character.id),
        );
      },
      { error: CHARACTER_TOAST.duplicateFailed },
    );
    if (isDone && copies.length) {
      const noun = !characters.length ? 'folder' : !folders.length ? 'character' : 'item';
      toast.success(duplicatedMessage(copies.length, noun));
    }
    return isDone ? copies : null;
  };

  const remove = (items: CharacterItem[], onDeleted?: () => void) => {
    const folders = recordIds(items, 'folder');
    const characters = recordIds(items, 'artwork');
    const count = items.length;
    const single = count === 1 ? (items[0].kind === 'folder' ? 'folder' : 'character') : null;
    const folderNote = folders.length ? ' Characters inside a deleted folder are removed too.' : '';

    confirm({
      title: single ? `Delete this ${single}?` : `Delete ${count} character items?`,
      description: (
        <>
          {single
            ? deleteCopy(single, items[0].name)
            : deleteCopy('', `${count} selected character items`)}
          {folderNote}
        </>
      ),
      onConfirm: async () => {
        const isDeleted = await run(
          () =>
            Promise.all([
              ...(folders.length ? [deleteCharacterFolders(folders)] : []),
              ...(characters.length ? [deleteCharacters(characters)] : []),
            ]),
          {
            error: CHARACTER_TOAST.deleteFailed,
            success: [
              single === 'folder'
                ? 'Library deleted'
                : single === 'character'
                  ? 'Character deleted'
                  : `${count} items deleted`,
            ],
          },
          () => removeCharacterEntries(queryClient, { folders, characters }),
        );
        if (!isDeleted) return;
        close();
        onDeleted?.();
      },
    });
  };

  /** `null` sends the characters back to the root. */
  const move = (items: CharacterItem[], folderRecordId: number | null) => {
    const characters = recordIds(items, 'artwork');
    return run(
      async () => {
        if (folderRecordId === null) await removeCharactersFromFolder(characters);
        else await moveCharactersToFolder(characters, folderRecordId);
      },
      {
        error: CHARACTER_TOAST.moveFailed,
        success: ['Move successful', 'Your object has been moved.'],
      },
      () => removeCharacterEntries(queryClient, { characters }),
    );
  };

  const tags = (item: CharacterItem): Omit<TagsSectionProps, 'className'> => {
    const current = item.tags ?? [];
    const currentIds = current.map((tag) => tag.id);
    const save = (body: { tagIds: number[]; tagName?: string }, error?: string) =>
      run(
        () =>
          item.kind === 'folder'
            ? setCharacterFolderTags(item.recordId, body)
            : setCharacterTags(item.recordId, body),
        { error },
        (saved) => {
          patchCharacterTags(
            queryClient,
            { id: item.recordId, type: item.kind === 'folder' ? 'FOLDER' : 'CHARACTER' },
            saved,
          );
          if (body.tagName) queryClient.invalidateQueries({ queryKey: [TAG_LIST_QUERY_KEY] });
        },
      );

    return {
      tags: current.map((tag) => tag.name),
      onSelectTag: (tagId) =>
        void save({ tagIds: [...currentIds, tagId] }, CHARACTER_TOAST.addTagFailed),
      onAddTag: (tagName) =>
        void save({ tagIds: currentIds, tagName }, CHARACTER_TOAST.addTagFailed),
      onRemoveTag: (index) =>
        void save({ tagIds: currentIds.filter((_, position) => position !== index) }),
      onDeleteTag: (tagId) => deleteTagMutation.mutate(tagId),
    };
  };

  return {
    createFolder,
    rename,
    duplicate,
    remove,
    move,
    tags,
    isPending: pendingCount > 0,
  };
}
