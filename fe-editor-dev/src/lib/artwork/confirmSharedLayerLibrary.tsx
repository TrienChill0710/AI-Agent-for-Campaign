import Button from '@/components/system/Button/Button';
import { useModalStore } from '@/stores/modalStore';

const SUBJECT = { library: 'library', color: 'color library' } as const;

const ACTION = {
  update: {
    verb: 'Update',
    preposition: 'for',
    confirmLabel: 'Update all',
    outcome: (count: number, subject: string) =>
      `All ${count} shared layers will be updated to the new ${subject}.`,
  },
  remove: {
    verb: 'Remove',
    preposition: 'from',
    confirmLabel: 'Remove all',
    outcome: (count: number, subject: string) =>
      `The ${subject} will be removed from all ${count} shared layers.`,
  },
} as const;

export type SharedLayerLibraryKind = keyof typeof SUBJECT;
export type SharedLayerLibraryAction = keyof typeof ACTION;

export function confirmSharedLayerLibrary(
  kind: SharedLayerLibraryKind,
  sharedLayerCount: number,
  action: SharedLayerLibraryAction = 'update',
): Promise<boolean> {
  const subject = SUBJECT[kind];
  const { verb, preposition, confirmLabel, outcome } = ACTION[action];
  const title = `${verb} ${subject} ${preposition} all shared layers?`;
  return new Promise((resolve) => {
    const close = () =>
      useModalStore.setState((s) => ({
        generalModal: { ...s.generalModal, component: undefined, isOpen: false },
      }));
    const settle = (confirmed: boolean) => {
      resolve(confirmed);
      close();
    };
    useModalStore.setState((s) => ({
      generalModal: {
        ...s.generalModal,
        isOpen: true,
        title,
        isCloseIcon: false,
        isDismissable: true,
        width: 522,
        overlayClassName: undefined,
        modalClassName: undefined,
        onClose: () => resolve(false),
        component: (
          <div className='flex flex-col gap-4'>
            <p className='text-sm text-(--content-neutral-medium)'>
              This layer is shared with {sharedLayerCount - 1} other{' '}
              {sharedLayerCount - 1 === 1 ? 'layer' : 'layers'}. Shared layers always use the same{' '}
              {subject} so their Personalize collections stay in sync.{' '}
              {outcome(sharedLayerCount, subject)}
            </p>
            <div className='flex justify-end gap-3'>
              <Button variant='outline' color='neutral' size='small' onPress={() => settle(false)}>
                Cancel
              </Button>
              <Button variant='fill' color='primary' size='small' onPress={() => settle(true)}>
                {confirmLabel}
              </Button>
            </div>
          </div>
        ),
      },
    }));
  });
}
