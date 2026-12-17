'use client';

import { useCallback } from 'react';
import Button from '@/components/system/Button/Button';
import type { ArtworkPageOperations } from '@/hooks/artwork/editor/useArtworkPageOperations';
import { useGeneralModal } from '@/hooks/useModal.hook';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/**
 * Duplicate a page. The backend copies the SAVED version of a page, so a page
 * with unsaved edits first asks the user to save: [Save & duplicate] runs a
 * silent save (no toast/redirect) then duplicates; a failed save aborts.
 * `onBeforeDialog` closes the Pages popover so the modal is not hidden behind it.
 */
export function useDuplicatePageWithSaveConfirm(
  operations: ArtworkPageOperations,
  saveSilently: () => Promise<void>,
) {
  const { handleOpen, handleClose } = useGeneralModal();
  const { duplicatePage, checkPageLimit } = operations;

  return useCallback(
    async (pageId: number, onBeforeDialog: () => void) => {
      // At the page cap: toast now rather than saving first and failing after.
      if (!checkPageLimit()) return;
      // Flush the debounced auto-commit so an edit made just now counts as unsaved.
      useArtworkEditorStore.getState().commitCanvas();
      const isDirty = useArtworkEditorStore.getState().dirtyPageIds.includes(pageId);
      if (!isDirty) {
        await duplicatePage(pageId);
        return;
      }
      onBeforeDialog();
      const saveAndDuplicate = async () => {
        handleClose();
        const { setPendingPageOp } = useArtworkEditorStore.getState();
        // Spinner on this row while saving; released before the duplicate request claims it.
        setPendingPageOp({ type: 'duplicate', pageId });
        try {
          await saveSilently();
        } catch {
          return; // the save mutation already toasted the error
        } finally {
          setPendingPageOp(null);
        }
        await duplicatePage(pageId);
      };
      handleOpen({
        isOpen: true,
        title: 'Save changes before duplicating?',
        component: (
          <div className='flex flex-col gap-4'>
            <p className='text-sm text-(--content-neutral-medium)'>
              This page has unsaved changes. They will be saved to the artwork first, then the page
              is duplicated.
            </p>
            <div className='flex justify-end gap-3'>
              <Button variant='outline' color='neutral' size='small' onPress={handleClose}>
                Cancel
              </Button>
              <Button
                variant='fill'
                color='primary'
                size='small'
                onPress={() => void saveAndDuplicate()}
              >
                Save &amp; duplicate
              </Button>
            </div>
          </div>
        ),
        isCloseIcon: false,
        width: 522,
      });
    },
    [checkPageLimit, duplicatePage, handleClose, handleOpen, saveSilently],
  );
}
