'use client';

import type { TagsSectionProps } from '@/components/common/TagsSection';
import { useCollectionTags } from '@/hooks/collection/useCollectionTags';
import { useDeleteTag } from '@/hooks/tag/useDeleteTag';
import type { TagRecord } from '@/types/library.types';

interface TaggedCollection {
  id: number;
  tags?: TagRecord[];
}

export function useCollectionTagActions(libraryId: number | string) {
  const deleteTag = useDeleteTag();
  const setTags = useCollectionTags({ libraryId });

  return (collection?: TaggedCollection): Omit<TagsSectionProps, 'className'> => {
    const tagIds = collection?.tags?.map((tag) => tag.id) ?? [];

    return {
      tags: collection?.tags?.map((tag) => tag.name) ?? [],
      onAddTag: (tagName) => collection && setTags.mutate({ id: collection.id, tagIds, tagName }),
      onSelectTag: (tagId) =>
        collection &&
        !tagIds.includes(tagId) &&
        setTags.mutate({ id: collection.id, tagIds: [...tagIds, tagId] }),
      onRemoveTag: (index) => {
        const removed = collection?.tags?.[index];
        if (!collection || !removed) return;
        setTags.mutate({ id: collection.id, tagIds: tagIds.filter((id) => id !== removed.id) });
      },
      onDeleteTag: (tagId) => deleteTag.mutate(tagId),
    };
  };
}
