'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useDeleteCliparts } from '@/hooks/clipart/useDeleteCliparts';
import { invalidateCollectionSurfaces } from '@/hooks/collection/invalidateCollectionSurfaces';
import { useCollectionTags } from '@/hooks/collection/useCollectionTags';
import { useDeleteCollection } from '@/hooks/collection/useDeleteCollection';
import { useDeleteTag } from '@/hooks/tag/useDeleteTag';
import { useDeleteModal } from '@/hooks/useModal.hook';
import type { SelectionState } from '@/stores/clipartStore';
import type { CollectionRecord } from '@/types/library.types';

interface UsePropertyPanelActionsOptions {
  libraryId: number;
  selection: SelectionState;
  collectionData?: CollectionRecord;
  clearSelection: () => void;
}

export function usePropertyPanelActions({
  libraryId,
  selection,
  collectionData,
  clearSelection,
}: UsePropertyPanelActionsOptions) {
  const queryClient = useQueryClient();
  const { handleOpen: openDeleteModal, handleClose: closeDeleteModal } = useDeleteModal();

  const deleteCollectionMutation = useDeleteCollection({
    libraryId,
    onDeleted: () => {
      invalidateCollectionSurfaces(queryClient);
      clearSelection();
      closeDeleteModal();
    },
  });

  const deleteClipartMutation = useDeleteCliparts({
    libraryId,
    collectionId: selection.collectionId ?? 0,
    onDeleted: () => {
      clearSelection();
      closeDeleteModal();
    },
  });

  const deleteTagMutation = useDeleteTag();
  const tagsMutation = useCollectionTags({ libraryId });

  const currentTagIds = () => collectionData?.tags?.map((tag) => tag.id) ?? [];
  const isCollectionSelected = () => Boolean(selection.id) && selection.type === 'collection';

  const handleSelectTag = (tagId: number) => {
    if (!isCollectionSelected()) return;
    tagsMutation.mutate({ id: selection.id as number, tagIds: [...currentTagIds(), tagId] });
  };

  const handleAddTag = (tagName: string) => {
    if (!isCollectionSelected()) return;
    tagsMutation.mutate({ id: selection.id as number, tagIds: currentTagIds(), tagName });
  };

  const handleRemoveTag = (index: number) => {
    if (!isCollectionSelected() || !collectionData?.tags) return;
    const tagToRemove = collectionData.tags[index];
    if (!tagToRemove) return;

    tagsMutation.mutate({
      id: selection.id as number,
      tagIds: collectionData.tags.filter((tag) => tag.id !== tagToRemove.id).map((tag) => tag.id),
    });
  };

  const handleDeleteTag = (tagId: number) => deleteTagMutation.mutate(tagId);

  const performDelete = () => {
    if (!selection.type || !selection.id) return;

    if (selection.type === 'collection') {
      deleteCollectionMutation.mutate([selection.id]);
    } else {
      deleteClipartMutation.mutate([selection.id]);
    }
  };

  const handleDelete = () => {
    if (!selection.type || !selection.id) return;
    const isCollection = selection.type === 'collection';

    openDeleteModal({
      title: isCollection ? 'Delete Collection?' : 'Delete Clipart?',
      content: (
        <p className='text-(--content-neutral-medium)'>
          {isCollection
            ? 'Once deleted, this collection will be permanently removed. This action cannot be undone.'
            : 'Once deleted, this clipart will be permanently removed. This action cannot be undone.'}
        </p>
      ),
      handleDelete: performDelete,
    });
  };

  return { handleSelectTag, handleAddTag, handleRemoveTag, handleDeleteTag, handleDelete };
}
