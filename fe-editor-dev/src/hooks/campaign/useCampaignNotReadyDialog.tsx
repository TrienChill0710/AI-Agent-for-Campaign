'use client';

import { useCallback } from 'react';
import Button from '@/components/system/Button/Button';
import { useGeneralModal } from '@/hooks/useModal.hook';

const REQUIRED_STEPS = ['Step 1: Choose artwork and mockup', 'Step 2: Link Shopify product'];

export function useCampaignNotReadyDialog() {
  const { handleOpen, handleClose } = useGeneralModal();

  const open = useCallback(
    (completedStep: number) => {
      const missing = REQUIRED_STEPS.filter((_, index) => completedStep <= index);
      handleOpen({
        title: 'Campaign is not ready to publish',
        width: 522,
        isCloseIcon: true,
        component: (
          <div className='flex flex-col gap-4'>
            <p className='t14-regular text-(--content-neutral-medium)'>
              {missing.length > 0
                ? 'Complete these steps before publishing:'
                : 'Make sure every variant of the linked products is linked to a mockup.'}
            </p>
            {missing.length > 0 && (
              <ul className='list-disc pl-5 t14-medium text-(--content-neutral-strong)'>
                {missing.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            )}
            <div className='flex justify-end'>
              <Button variant='fill' color='primary' size='small' onPress={handleClose}>
                Got it
              </Button>
            </div>
          </div>
        ),
      });
    },
    [handleClose, handleOpen],
  );

  return { open };
}
