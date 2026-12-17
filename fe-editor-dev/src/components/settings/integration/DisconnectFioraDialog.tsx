'use client';

import { OctagonAlert, ShieldCheck } from 'lucide-react';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';

interface DisconnectFioraDialogProps {
  readonly isOpen: boolean;
  readonly makeitEmail: string;
  readonly fioraEmail: string;
  readonly activeCampaigns: number;
  readonly isPending: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}

const KEPT = [
  'Running jobs will finish normally.',
  'Previous synced Cliparts and 60-day run history will NOT be deleted',
];

/** Disconnect confirmation (spec P05 §7, Figma 364:28866). */
export default function DisconnectFioraDialog({
  isOpen,
  makeitEmail,
  fioraEmail,
  activeCampaigns,
  isPending,
  onClose,
  onConfirm,
}: DisconnectFioraDialogProps) {
  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
      width={522}
      isDismissable={!isPending}
    >
      <Dialog.Content aria-label='Disconnect Fiora from MakeIt'>
        <Dialog.Body>
          {/* Figma 364:28866: 24 around, 16 between blocks and above the buttons. */}
          <div className='flex flex-col gap-4 px-6 pt-6 pb-4'>
            <h2 className='m-0 t24-semibold text-(--content-neutral-strong)'>
              Disconnect Fiora from MakeIt?
            </h2>
            <p className='m-0 t14-regular text-(--content-neutral-medium)'>
              You are about to{' '}
              <strong className='t14-semibold text-(--content-neutral-strong)'>
                unlink Fiora ({fioraEmail}) from MakeIt ({makeitEmail}).
              </strong>{' '}
              Here&apos;s what will happen:
            </p>

            <div className='flex flex-col gap-2 py-1'>
              <div className='overflow-hidden rounded-2xl'>
                <div className='flex items-center gap-2.5 bg-(--background-danger-subtle) px-4 py-3'>
                  <OctagonAlert
                    size={20}
                    aria-hidden='true'
                    className='text-(--content-danger-default)'
                  />
                  <p className='m-0 t12-semibold text-(--content-danger-default)'>
                    What will change
                  </p>
                </div>
                <div className='flex flex-col gap-2 bg-(--background-neutral-light) px-4 py-4'>
                  {activeCampaigns > 0 ? (
                    <>
                      <p className='m-0 t14-semibold text-(--content-neutral-strong)'>
                        {activeCampaigns} active {activeCampaigns === 1 ? 'campaign' : 'campaigns'}{' '}
                        affected
                      </p>
                      <p className='m-0 t12-regular text-(--content-neutral-medium)'>
                        They will stop calling Fiora AI
                      </p>
                    </>
                  ) : (
                    <>
                      <p className='m-0 t14-semibold text-(--content-neutral-strong)'>
                        MakeIt will no longer use your Fiora Flows
                      </p>
                      <p className='m-0 t12-regular text-(--content-neutral-medium)'>
                        You&apos;ll need to reconnect before adding Fiora effects to new campaigns.
                      </p>
                    </>
                  )}
                </div>
              </div>
              <ul className='m-0 flex list-none flex-col gap-3 p-3'>
                {KEPT.map((line) => (
                  <li key={line} className='flex items-center gap-2'>
                    <ShieldCheck
                      size={20}
                      aria-hidden='true'
                      className='shrink-0 text-(--content-success-default)'
                    />
                    <span className='t12-regular text-(--content-neutral-strong)'>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Dialog.Body>
        <Dialog.Footer className='border-t-0! pt-0! pb-6! gap-3!'>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            autoFocus
            isDisabled={isPending}
            onPress={onClose}
          >
            Cancel
          </Button>
          <Button
            variant='fill'
            color='neutral'
            size='small'
            isDisabled={isPending}
            onPress={onConfirm}
          >
            {isPending ? 'Disconnecting…' : 'Disconnect Fiora'}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
