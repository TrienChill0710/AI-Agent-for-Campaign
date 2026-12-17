'use client';

import type React from 'react';
import Button from '@/components/system/Button/Button';
import { OBJECT_ONBOARDING_STEPS } from '@/constants/artworkObject.constants';

interface ObjectOnboardingBubbleProps {
  step: 1 | 2;
  onDismiss: () => void;
}

export default function ObjectOnboardingBubble({
  step,
  onDismiss,
}: ObjectOnboardingBubbleProps): React.ReactElement {
  const { title, body } = OBJECT_ONBOARDING_STEPS[step - 1];
  const isSecondStep = step === 2;

  return (
    <div
      className={`pointer-events-auto flex ${
        isSecondStep ? 'flex-col items-center' : 'items-start'
      }`}
      data-panel
    >
      {!isSecondStep && (
        <div className='mt-17 h-0 w-0 border-y-8 border-r-8 border-y-transparent border-r-(--background-common-surface) drop-shadow-[-1px_0_1px_rgba(0,0,0,0.08)]' />
      )}
      <div className='-ml-px w-78 rounded-2xl bg-(--background-common-surface) p-3 shadow-(--effect-elevation-bottom-100)'>
        <p className='m-0 t14-semibold text-(--content-neutral-strong)'>{title}</p>
        <p className='mt-3 t12-regular text-(--content-neutral-medium)'>{body}</p>
        <div className='mt-6 flex items-center justify-between'>
          <span className='t12-regular text-(--content-neutral-medium)'>{step}/2</span>
          <Button variant='fill' color='primary' size='small' onPress={onDismiss}>
            Got It
          </Button>
        </div>
      </div>
      {isSecondStep && (
        <div className='h-0 w-0 border-x-8 border-t-8 border-x-transparent border-t-(--background-common-surface) drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]' />
      )}
    </div>
  );
}
