'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { useDeleteModal } from '@/hooks/useModal.hook';
import { artworkAssetsControllerDeleteMutation } from '@/lib/api/@tanstack/react-query.gen';
import {
  forgetUserFontAssets,
  listUserFontAssetIds,
} from '@/lib/artwork/textEngine/fonts/providers/fontBackend';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const DELETE_FONT_MUTATION_KEY = 'delete-font';

export function useFontDelete(onRequest?: () => void) {
  const artworkId = useArtworkRouteId();
  const { mutateAsync: deleteAsset } = useMutation({
    ...artworkAssetsControllerDeleteMutation(),
    mutationKey: [DELETE_FONT_MUTATION_KEY],
  });
  const {
    handleOpen: openDeleteModal,
    handleClose: closeDeleteModal,
    setLoading: setDeleteModalLoading,
  } = useDeleteModal();

  const deleteFont = useCallback(
    async (family: string): Promise<boolean> => {
      if (artworkId === null) return false;
      const deleted: number[] = [];
      try {
        for (const id of listUserFontAssetIds(family)) {
          await deleteAsset({ path: { artworkId, id } });
          deleted.push(id);
        }
        return true;
      } catch {
        return false;
      } finally {
        forgetUserFontAssets(family, deleted);
      }
    },
    [artworkId, deleteAsset],
  );

  const requestDelete = useCallback(
    (family: string) => {
      onRequest?.();
      openDeleteModal({
        title: 'Delete this font?',
        content:
          'Once deleted, this font will be permanently removed. This action cannot be undone.',
        handleDelete: async () => {
          setDeleteModalLoading(true);
          const deleted = await deleteFont(family);
          setDeleteModalLoading(false);
          if (!deleted) return;
          closeDeleteModal();
          useArtworkEditorStore.getState().resetFontFamily(family);
        },
      });
    },
    [onRequest, openDeleteModal, closeDeleteModal, setDeleteModalLoading, deleteFont],
  );

  return { requestDelete };
}
