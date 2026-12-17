'use client';

import { Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import AddImageButton from '@/components/system/AddImageButton/AddImageButton';
import Button from '@/components/system/Button/Button';
import { Readout, Story, Variant } from '../StoryKit';

const MAX_IMAGES = 5;

export default function AddImageButtonStories() {
  const [imageCount, setImageCount] = useState(2);

  return (
    <>
      <Story
        title='States'
        description='A fixed 64px tile with a built-in "Add image" accessible name. Hover and press change the border; keyboard focus adds an outline.'
      >
        <Variant label='Default' className='w-32'>
          <AddImageButton />
        </Variant>
        <Variant label='Disabled' className='w-32'>
          <AddImageButton isDisabled />
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='Sits at the end of a thumbnail strip and disables itself when the limit is reached.'
      >
        <Variant label='onPress' stack>
          <div className='flex flex-wrap items-center gap-3'>
            {Array.from({ length: imageCount }, (_, index) => index + 1).map((position) => (
              <div
                key={position}
                role='img'
                aria-label={`Mockup image ${position}`}
                className='flex size-16 items-center justify-center rounded-lg border border-(--border-neutral-light) bg-(--background-neutral-light) text-(--content-neutral-medium)'
              >
                <ImageIcon size={24} aria-hidden='true' />
              </div>
            ))}
            <AddImageButton
              isDisabled={imageCount >= MAX_IMAGES}
              onPress={() => setImageCount((count) => Math.min(count + 1, MAX_IMAGES))}
            />
          </div>
          <Button
            variant='outline'
            color='neutral'
            size='small'
            isDisabled={imageCount === 0}
            onPress={() => setImageCount((count) => Math.max(count - 1, 0))}
          >
            Remove last image
          </Button>
          <div className='flex flex-wrap gap-2'>
            <Readout label='images'>
              {imageCount} of {MAX_IMAGES}
            </Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
