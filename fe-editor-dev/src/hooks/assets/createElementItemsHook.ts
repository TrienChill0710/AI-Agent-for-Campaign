'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { AssetItem } from '@/components/assets/AssetItemCard';
import toast from '@/components/system/Toast/Toast';
import { assetPageLimit } from '@/constants/assets.constant';
import { useCollection } from '@/hooks/collection/useCollection';
import { useDeleteModal } from '@/hooks/useModal.hook';
import type {
  ElementAssetHooksOptions,
  ElementItemId,
  ElementRecordLike,
} from '@/interfaces/elementAsset.interface';
import type {
  AssetItemActions,
  AssetRemoveOptions,
  FolderTreeAsset,
} from '@/interfaces/folderTreeAsset.interface';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { apiErrorMessage } from '@/utils/apiError.util';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import type { ThumbnailSaveFields } from '@/types/library.types';
import { cropFromRecord, thumbnailFields } from '@/utils/thumbnailFields.util';
import { duplicateName } from '@/utils/duplicate.utils';

type ItemHookOptions<TRecord extends ElementRecordLike> = Pick<
  ElementAssetHooksOptions<TRecord>,
  'fit' | 'thumbnailUpdatedMessage' | 'useRecords' | 'useUpdate' | 'useDelete' | 'useCreate'
>;

/** Reads one collection's items and exposes the writes its cards can run. */
export function createElementItemsHook<TRecord extends ElementRecordLike>({
  fit,
  thumbnailUpdatedMessage,
  useRecords,
  useUpdate,
  useDelete,
  useCreate,
}: ItemHookOptions<TRecord>): FolderTreeAsset['useItems'] {
  return (libraryId, collectionId, order) => {
    const { handleClose: closeDeleteModal } = useDeleteModal();
    const { collection, isLoading: isCollectionLoading } = useCollection(libraryId, collectionId);
    const {
      items: records,
      isLoading,
      paging,
    } = useRecords({
      libraryId,
      collectionId,
      limit: assetPageLimit,
      ...order,
    });

    const update = useUpdate({ libraryId });
    // The confirm modal never closes itself; whoever ran the delete has to.
    const remove = useDelete({ libraryId, collectionId, onDeleted: closeDeleteModal });
    const create = useCreate({
      libraryId,
      collectionId,
      failureMessage: 'Failed to duplicate. Please try again.',
    });
    const uploadThumbnail = useMutation({
      ...uploadMutation('image'),
      mutationKey: ['upload-image', 'no-message'],
    });

    const items = useMemo<AssetItem[]>(
      () =>
        records.map((record) => ({
          id: record.id,
          name: record.name,
          imageUrl: record.media?.fileUrl,
          // Until an item gets a thumbnail of its own, its file stands in, as a clipart's does.
          thumbnailUrl: record.thumbnailMedia?.fileUrl ?? record.media?.fileUrl,
          sourceImageUrl: record.media?.fileUrl,
          thumbnailCrop: cropFromRecord(record),
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          fit,
        })),
      [records],
    );

    const rename = useCallback(
      (id: ElementItemId, name: string) =>
        update.mutateAsync({ collectionId, id, name }).then(
          () => true,
          () => false,
        ),
      [update, collectionId],
    );

    /**
     * There is no duplicate endpoint below collection level, so a copy is a new
     * item pointing at the media the original already uploaded.
     */
    const duplicate = useCallback(
      (ids: ElementItemId[]) => {
        const taken = records.map((record) => record.name);
        const payload = ids.flatMap((id) => {
          const source = records.find((record) => String(record.id) === String(id));
          if (!source?.media) return [];

          const name = duplicateName(source.name, taken);
          taken.push(name);
          return [
            {
              name,
              mediaId: source.media.id,
              ...(source.thumbnailMedia ? { thumbnailMediaId: source.thumbnailMedia.id } : {}),
            },
          ];
        });

        if (!payload.length) return Promise.resolve([]);

        // The create endpoints answer with the records they made; where they sit is the API's call.
        return create.mutateAsync(payload) as Promise<Array<{ id: number }>>;
      },
      [records, create],
    );

    /** The modal hands back a rendered crop, which becomes the thumbnail media. */
    const changeThumbnail = useCallback(
      async (id: ElementItemId, value: ThumbnailValue) => {
        let fields: ThumbnailSaveFields;
        try {
          fields = await thumbnailFields(
            value,
            async (file, variant) =>
              (await uploadThumbnail.mutateAsync({ files: [file], variant }))[0].mediaId,
          );
        } catch (error) {
          toast.danger(apiErrorMessage(error, 'Failed to update thumbnail. Please try again.'));
          return false;
        }
        try {
          await update.mutateAsync({ collectionId, id, ...fields });
        } catch {
          return false;
        }
        if (thumbnailUpdatedMessage) toast.success(thumbnailUpdatedMessage);
        return true;
      },
      [uploadThumbnail, update, collectionId],
    );

    const removeItems = useCallback(
      (ids: ElementItemId[], { onRemoved }: AssetRemoveOptions = {}) =>
        remove.mutateAsync(ids, { onSuccess: onRemoved }).catch(() => undefined),
      [remove],
    );

    const actions = useMemo<AssetItemActions>(
      () => ({
        rename,
        remove: removeItems,
        duplicate,
        changeThumbnail,
        isPending:
          update.isPending || remove.isPending || create.isPending || uploadThumbnail.isPending,
      }),
      [
        rename,
        removeItems,
        remove.isPending,
        duplicate,
        changeThumbnail,
        update.isPending,
        create.isPending,
        uploadThumbnail.isPending,
      ],
    );

    return {
      items,
      collectionName: collection?.name ?? 'Collection',
      isLoading,
      isMissing: !isCollectionLoading && !collection,
      actions,
      paging,
    };
  };
}
