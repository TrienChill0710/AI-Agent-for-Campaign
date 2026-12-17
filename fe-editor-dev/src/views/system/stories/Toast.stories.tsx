'use client';

import { useState } from 'react';
import Button from '@/components/system/Button/Button';
import toast, { type ToastState } from '@/components/system/Toast/Toast';
import { Readout, Story, Variant } from '../StoryKit';

const STATES: ToastState[] = ['success', 'warn', 'danger'];

const COPY: Record<
  ToastState,
  { noun: string; subject: string; title: string; description: string }
> = {
  success: {
    noun: 'success',
    subject: 'saved',
    title: 'Artwork saved',
    description: 'Summer sunset tee is up to date in 2 campaigns.',
  },
  warn: {
    noun: 'warning',
    subject: 'low resolution',
    title: 'Low resolution image',
    description: 'The image may look blurry when printed at this size.',
  },
  danger: {
    noun: 'danger',
    subject: 'upload failed',
    title: 'Upload failed',
    description: 'The file is larger than 50 MB. Compress it and try again.',
  },
};

function Trigger({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Button variant='outline' color='neutral' size='medium' onPress={onPress}>
      {children}
    </Button>
  );
}

export default function ToastStories() {
  const [isDeleted, setIsDeleted] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [closedCount, setClosedCount] = useState(0);

  return (
    <>
      <Story
        title='States'
        description='toast.success, toast.warn and toast.danger with a title only. Toasts appear at the bottom right and close after 5 seconds; at most 3 are visible at once.'
        layout='grid'
      >
        {STATES.map((state) => (
          <Variant key={state} label={state}>
            <Trigger onPress={() => toast[state](COPY[state].title)}>
              {`Show ${COPY[state].noun} toast`}
            </Trigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='With description'
        description='The second argument adds a line of supporting text under the title.'
        layout='grid'
      >
        {STATES.map((state) => (
          <Variant key={state} label={state}>
            <Trigger onPress={() => toast[state](COPY[state].title, COPY[state].description)}>
              {`Show ${COPY[state].subject} toast`}
            </Trigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='Interactive'
        description='success and danger accept an action { label, onClick }; pressing it runs the handler and dismisses the toast. success also takes options.onClose, which runs once the toast is gone.'
        layout='grid'
      >
        <Variant label='success + action' stack>
          <Trigger
            onPress={() => {
              setIsDeleted(true);
              toast.success('Mockup deleted', 'Classic tee — front was removed.', {
                label: 'Undo',
                onClick: () => setIsDeleted(false),
              });
            }}
          >
            Show undo toast
          </Trigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='mockup'>{isDeleted ? 'deleted' : 'in library'}</Readout>
          </div>
        </Variant>
        <Variant label='danger + action' stack>
          <Trigger
            onPress={() =>
              toast.danger('Could not load products', undefined, {
                label: 'Retry',
                onClick: () => setRetryCount((count) => count + 1),
              })
            }
          >
            Show retry toast
          </Trigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='retries'>{retryCount}</Readout>
          </div>
        </Variant>
        <Variant label='success + onClose' stack>
          <Trigger
            onPress={() =>
              toast.success('Campaign published', 'This toast closes in 5 seconds.', undefined, {
                onClose: () => setClosedCount((count) => count + 1),
              })
            }
          >
            Show published toast
          </Trigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='closed'>{closedCount}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
