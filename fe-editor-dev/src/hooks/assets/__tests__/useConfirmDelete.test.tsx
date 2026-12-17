import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import { useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useModalStore } from '@/stores/modalStore';

beforeEach(() => {
  useModalStore.setState((s) => ({ deleteModal: { ...s.deleteModal, isOpen: false } }));
});

function Trigger(options: { description: ReactNode; usage?: ReactNode; onConfirm: () => void }) {
  const { confirm } = useConfirmDelete();
  return (
    <button type='button' onClick={() => confirm({ title: 'Delete this library?', ...options })}>
      Delete it
    </button>
  );
}

const openDialog = async (options: Parameters<typeof Trigger>[0]) => {
  render(
    <>
      <Trigger {...options} />
      <DeleteModal />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Delete it' }));
  return screen.findByRole('dialog');
};

describe('useConfirmDelete', () => {
  it('asks with plain copy and runs the delete once confirmed', async () => {
    const onConfirm = vi.fn();
    const dialog = await openDialog({ description: 'This cannot be undone.', onConfirm });

    expect(within(dialog).getByText('Delete this library?')).toBeInTheDocument();
    expect(within(dialog).getByText('This cannot be undone.')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('shows rich copy and where the asset is used before asking', async () => {
    const dialog = await openDialog({
      description: (
        <>
          Once deleted, the library <strong>Summer pack</strong> will be permanently removed.
        </>
      ),
      usage: <p>Used in 2 campaigns</p>,
      onConfirm: vi.fn(),
    });

    expect(within(dialog).getByText('Summer pack')).toBeInTheDocument();
    expect(within(dialog).getByText('Used in 2 campaigns')).toBeInTheDocument();
  });
});
