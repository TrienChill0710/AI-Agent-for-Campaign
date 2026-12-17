'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import toast from '@/components/system/Toast/Toast';
import { deleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { type ReplaceableItemType, useReplaceItemFile } from '@/hooks/assets/useReplaceItemFile';
import { invalidateColorSurfaces } from '@/hooks/color/invalidateColorSurfaces';
import { useDeleteColors } from '@/hooks/color/useDeleteColors';
import { useUpdateColor } from '@/hooks/color/useUpdateColor';
import { useChangeClipartThumbnail } from '@/hooks/clipart/useChangeClipartThumbnail';
import { useCreateCliparts } from '@/hooks/clipart/useCreateCliparts';
import { useDeleteCliparts } from '@/hooks/clipart/useDeleteCliparts';
import { useUpdateClipart } from '@/hooks/clipart/useUpdateClipart';
import { useCreateFonts } from '@/hooks/font/useCreateFonts';
import { useDeleteFonts } from '@/hooks/font/useDeleteFonts';
import { useUpdateFont } from '@/hooks/font/useUpdateFont';
import { useCreatePatterns } from '@/hooks/pattern/useCreatePatterns';
import { useDeletePatterns } from '@/hooks/pattern/useDeletePatterns';
import { useUpdatePattern } from '@/hooks/pattern/useUpdatePattern';
import { useCreateVectors } from '@/hooks/vector/useCreateVectors';
import { useDeleteVectors } from '@/hooks/vector/useDeleteVectors';
import { useUpdateVector } from '@/hooks/vector/useUpdateVector';
import type { AssetListSearchRow } from '@/lib/services/assetListSearch.service';
import { duplicateColor } from '@/lib/services/color.service';
import { uploadMutation } from '@/lib/upload/typedUpload';
import type { CreateClipartItem } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { duplicatedMessage, duplicateName } from '@/utils/duplicate.utils';
import { thumbnailFields } from '@/utils/thumbnailFields.util';

interface Scope {
  libraryId: number;
  collectionId: number;
}

interface ItemWrites {
  rename: (id: number, name: string) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
  duplicate: (row: AssetListSearchRow, name: string) => Promise<unknown>;
  changeThumbnail: (id: number, value: ThumbnailValue) => Promise<unknown>;
}

const DUPLICATE_FAILED = 'Failed to duplicate. Please try again.';

const fileCopy = (row: AssetListSearchRow, name: string): CreateClipartItem | null =>
  row.media
    ? {
        name,
        mediaId: row.media.id,
        ...(row.thumbnailMedia ? { thumbnailMediaId: row.thumbnailMedia.id } : {}),
      }
    : null;

const noFile = () => Promise.reject(new Error('Nothing to copy'));

function useClipartWrites({ libraryId, collectionId }: Scope): ItemWrites {
  const update = useUpdateClipart({ libraryId });
  const remove = useDeleteCliparts({ libraryId, collectionId });
  const create = useCreateCliparts({ libraryId, collectionId, failureMessage: DUPLICATE_FAILED });
  const thumbnail = useChangeClipartThumbnail({ libraryId });
  return {
    rename: (id, name) => update.mutateAsync({ collectionId, id, name }),
    remove: (id) => remove.mutateAsync([id]),
    duplicate: (row, name) => {
      const copy = fileCopy(row, name);
      return copy ? create.mutateAsync({ cliparts: [copy] }) : noFile();
    },
    changeThumbnail: (id, value) => thumbnail.mutateAsync({ collectionId, id, value }),
  };
}

type UpdateHook = (options: { libraryId: number }) => {
  mutateAsync: (variables: { collectionId: number; id: number; name?: string }) => Promise<unknown>;
};
type DeleteHook = (options: { libraryId: number; collectionId: number }) => {
  mutateAsync: (ids: number[]) => Promise<unknown>;
};
type CreateHook = (options: {
  libraryId: number;
  collectionId: number;
  failureMessage?: string;
}) => { mutateAsync: (items: CreateClipartItem[]) => Promise<unknown> };

function elementWrites(useUpdate: UpdateHook, useDelete: DeleteHook, useCreate: CreateHook) {
  return function useElementWrites({ libraryId, collectionId }: Scope): ItemWrites {
    const update = useUpdate({ libraryId });
    const remove = useDelete({ libraryId, collectionId });
    const create = useCreate({ libraryId, collectionId, failureMessage: DUPLICATE_FAILED });
    const upload = useMutation({
      ...uploadMutation('image'),
      mutationKey: ['upload-image', 'no-message'],
    });
    return {
      rename: (id, name) => update.mutateAsync({ collectionId, id, name }),
      remove: (id) => remove.mutateAsync([id]),
      duplicate: (row, name) => {
        const copy = fileCopy(row, name);
        return copy ? create.mutateAsync([copy]) : noFile();
      },
      changeThumbnail: async (id, value) => {
        const fields = await thumbnailFields(
          value,
          async (file, variant) =>
            (await upload.mutateAsync({ files: [file], variant }))[0].mediaId,
        );
        return update.mutateAsync({ collectionId, id, ...fields });
      },
    };
  };
}

function useColorWrites({ libraryId, collectionId }: Scope): ItemWrites {
  const queryClient = useQueryClient();
  const update = useUpdateColor({ libraryId });
  const remove = useDeleteColors({ libraryId, collectionId });
  const copy = useMutation({
    mutationKey: ['create-colors', String(libraryId), String(collectionId), 'no-message'],
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      duplicateColor(libraryId, collectionId, id, name),
    onSuccess: () => invalidateColorSurfaces(queryClient),
    onError: (error) => toast.danger(apiErrorMessage(error, DUPLICATE_FAILED)),
  });
  const upload = useMutation({
    ...uploadMutation('image'),
    mutationKey: ['upload-image', 'no-message'],
  });
  return {
    rename: (id, name) => update.mutateAsync({ collectionId, id, name }),
    remove: (id) => remove.mutateAsync([id]),
    duplicate: (row, name) => copy.mutateAsync({ id: row.id, name }),
    changeThumbnail: async (id, value) => {
      const fields = await thumbnailFields(
        value,
        async (file, variant) => (await upload.mutateAsync({ files: [file], variant }))[0].mediaId,
      );
      return update.mutateAsync({ collectionId, id, ...fields });
    },
  };
}

const WRITES: Record<ReplaceableItemType | 'color', (scope: Scope) => ItemWrites> = {
  clipart: useClipartWrites,
  vector: elementWrites(
    useUpdateVector as unknown as UpdateHook,
    useDeleteVectors as unknown as DeleteHook,
    useCreateVectors as unknown as CreateHook,
  ),
  font: elementWrites(
    useUpdateFont as unknown as UpdateHook,
    useDeleteFonts as unknown as DeleteHook,
    useCreateFonts as unknown as CreateHook,
  ),
  pattern: elementWrites(
    useUpdatePattern as unknown as UpdateHook,
    useDeletePatterns as unknown as DeleteHook,
    useCreatePatterns as unknown as CreateHook,
  ),
  color: useColorWrites,
};

const isReplaceable = (type: string): type is ReplaceableItemType =>
  type in WRITES && type !== 'color';

export function useSearchResultItemActions(row: AssetListSearchRow, noun: string) {
  const canReplace = isReplaceable(row.assetType);
  const fileType = isReplaceable(row.assetType) ? row.assetType : 'clipart';
  const scope = { libraryId: row.libraryId ?? 0, collectionId: row.collectionId ?? 0 };
  const useWrites = WRITES[row.assetType === 'color' ? 'color' : fileType];
  const writes = useWrites(scope);
  const replaceFile = useReplaceItemFile(fileType, scope.libraryId);
  const { confirm, close } = useConfirmDelete();

  return {
    rename: (name: string) =>
      writes.rename(row.id, name).then(
        () => true,
        () => false,
      ),
    duplicate: () => {
      void writes.duplicate(row, duplicateName(row.name, [row.name])).then(
        () => toast.success(duplicatedMessage(1, noun)),
        () => undefined,
      );
    },
    remove: () =>
      confirm({
        title: `Delete this ${noun}?`,
        description: deleteCopy(noun, row.name),
        onConfirm: async () => {
          await writes.remove(row.id).catch(() => undefined);
          close();
        },
      }),
    changeThumbnail: (value: ThumbnailValue) =>
      writes.changeThumbnail(row.id, value).then(
        () => true,
        (error) => {
          toast.danger(apiErrorMessage(error, 'Failed to update thumbnail. Please try again.'));
          return false;
        },
      ),
    replace: canReplace
      ? (file: File) => replaceFile.replace({ collectionId: scope.collectionId, id: row.id, file })
      : undefined,
    replaceAccept: replaceFile.accept,
  };
}
