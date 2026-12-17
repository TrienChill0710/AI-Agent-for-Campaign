'use client';

import dayjs from 'dayjs';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';

interface CancelPlanDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly isPending: boolean;
  /** So the copy can tell the merchant exactly when access would end. */
  readonly cancelAt: string | null;
}

/**
 * Confirmation step for an irreversible, self-service cancellation: the API
 * cancels on Shopify itself, with no redirect and no second chance to back out,
 * so the merchant is asked once here before it is carried out.
 */
export default function CancelPlanDialog({
  isOpen,
  onClose,
  onConfirm,
  isPending,
  cancelAt,
}: CancelPlanDialogProps) {
  const endsAt = cancelAt ? dayjs(cancelAt).format('MMM D, YYYY') : 'the end of your current cycle';

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
      width={522}
      isDismissable={false}
    >
      <Dialog.Content aria-label='Confirm cancel plan'>
        <Dialog.Body>
          <div className='flex flex-col gap-4 p-6'>
            <div className='t24-semibold text-(--content-neutral-strong)'>Cancel your plan?</div>
            <div className='text-sm font-normal text-(--content-neutral-medium)'>
              Your plan stays active until {endsAt} — you've already paid for this cycle. After that
              it won't renew.
            </div>
          </div>
        </Dialog.Body>
        <Dialog.Footer className='border-t-0! pt-0! gap-3!'>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            isDisabled={isPending}
            onPress={onClose}
          >
            Keep plan
          </Button>
          {/* Labelled for assistive tech rather than renamed: the visible text
              matches the trigger button, so without this the two are announced
              identically and the confirming one is impossible to identify. */}
          <Button
            variant='fill'
            color='primary'
            size='small'
            isDisabled={isPending}
            onPress={onConfirm}
            aria-label={isPending ? 'Cancelling plan' : 'Confirm cancel plan'}
          >
            {isPending ? 'Cancelling…' : 'Cancel plan'}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
