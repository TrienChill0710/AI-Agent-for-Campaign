'use client';

import type { ReactNode } from 'react';
import { useDeleteModal } from '@/hooks/useModal.hook';

interface ConfirmDeleteOptions {
  title: string;
  /** Plain copy is set as a paragraph; rich copy (a bolded name, say) goes in as given. */
  description: ReactNode;
  /** Where the asset is already used, shown above the copy. */
  usage?: ReactNode;
  /** Label of the confirm button; "Delete" when not set. */
  confirmLabel?: string;
  /** Return the request's promise so the modal stays locked until it settles. */
  onConfirm: () => unknown;
}

export function useConfirmDelete() {
  const { handleOpen, handleClose, setLoading } = useDeleteModal();

  const confirm = ({ title, description, usage, confirmLabel, onConfirm }: ConfirmDeleteOptions) =>
    handleOpen({
      title,
      confirmLabel,
      content:
        typeof description === 'string' ? (
          <p className='text-(--content-neutral-medium)'>{description}</p>
        ) : (
          description
        ),
      usage,
      handleDelete: async () => {
        setLoading(true);
        try {
          await onConfirm();
        } finally {
          setLoading(false);
        }
      },
    });

  return { confirm, close: handleClose };
}

export const permanentDeleteCopy = (subject: string) =>
  `Once deleted, this ${subject} will be permanently removed. This action cannot be undone.`;

/** The spec's copy: the asset's name in bold, or the generic line when there is none. */
export const deleteCopy = (subject: string, name?: string): ReactNode =>
  name ? (
    <>
      Once deleted, the {subject}{' '}
      <span className='t14-semibold text-(--content-neutral-strong)'>{name}</span> will be
      permanently removed. This action cannot be undone.
    </>
  ) : (
    permanentDeleteCopy(subject)
  );
