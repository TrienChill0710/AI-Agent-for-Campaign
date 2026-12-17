'use client';

import { useState } from 'react';
import TitleField from '@/components/system/TitleField/TitleField';
import { Readout, Story, Variant } from '../StoryKit';

export default function TitleFieldStories() {
  const [title, setTitle] = useState('Summer tee collection');

  return (
    <>
      <Story
        title='Value and placeholder'
        description='The input grows with its content. Without a placeholder prop the built-in one is shown.'
        layout='grid'
      >
        <Variant label='default'>
          <TitleField aria-label='New library name' />
        </Variant>
        <Variant label='placeholder'>
          <TitleField aria-label='Campaign name' placeholder='Untitled campaign' />
        </Variant>
        <Variant label='defaultValue'>
          <TitleField aria-label='Library name' defaultValue='Holiday artworks' />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Hover or focus the default title to see the dashed underline. Disabled dims the title; read-only keeps full contrast but cannot be edited.'
        layout='grid'
      >
        <Variant label='Default'>
          <TitleField aria-label='Active library name' defaultValue='Holiday artworks' />
        </Variant>
        <Variant label='Disabled'>
          <TitleField
            aria-label='Archived library name'
            defaultValue='Holiday artworks'
            isDisabled
          />
        </Variant>
        <Variant label='Read-only'>
          <TitleField aria-label='Shared library name' defaultValue='Holiday artworks' isReadOnly />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange drive the title; the width follows every keystroke.'
        layout='column'
      >
        <Variant label='value + onChange' stack>
          <div className='max-w-full min-w-0 overflow-x-auto'>
            <TitleField
              aria-label='Editable campaign name'
              placeholder='Untitled campaign'
              value={title}
              onChange={setTitle}
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{title || 'empty'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
