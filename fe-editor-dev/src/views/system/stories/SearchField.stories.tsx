'use client';

import { useState } from 'react';
import SearchField from '@/components/system/SearchField/SearchField';
import { Readout, Story, Variant } from '../StoryKit';

const ARTWORKS = [
  'Retro sunset',
  'Mountain line art',
  'Vintage surf club',
  'Botanical sketch',
  'Neon city skyline',
  'Sunflower field',
];

export default function SearchFieldStories() {
  const [query, setQuery] = useState('sun');
  const [submitted, setSubmitted] = useState('');
  const matches = ARTWORKS.filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <Story
        title='Sizes'
        description='Field height: small 36px, medium 40px (default).'
        layout='grid'
      >
        <Variant label='small'>
          <SearchField size='small' label='Artworks' placeholder='Search artworks' />
        </Variant>
        <Variant label='medium'>
          <SearchField size='medium' label='Artworks' placeholder='Search artworks' />
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the field.'
        layout='grid'
      >
        <Variant label='label'>
          <SearchField label='Mockups' placeholder='Search mockups' />
        </Variant>
        <Variant label='isRequired'>
          <SearchField label='Product' placeholder='Search products' isRequired />
        </Variant>
        <Variant label='description'>
          <SearchField
            label='Campaigns'
            placeholder='Search campaigns'
            description='Search by title or campaign ID.'
          />
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='Without a label the placeholder is used as the accessible name. The clear button appears once the field has a value.'
        layout='grid'
      >
        <Variant label='placeholder'>
          <SearchField placeholder='Search artworks' />
        </Variant>
        <Variant label='defaultValue'>
          <SearchField placeholder='Search mockups' defaultValue='Hoodie' />
        </Variant>
      </Story>

      <Story
        title='States'
        description='The clear button stays visible but is turned off while the field is disabled or read-only.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <SearchField
            label='Mockups'
            placeholder='Search mockups'
            defaultValue='Hoodie'
            isDisabled
          />
        </Variant>
        <Variant label='Read-only'>
          <SearchField
            label='Campaigns'
            placeholder='Search campaigns'
            defaultValue='Summer sale'
            isReadOnly
          />
        </Variant>
        <Variant label='Invalid'>
          <SearchField
            label='Products'
            placeholder='Search products'
            defaultValue='?'
            isInvalid
            errorMessage='Enter at least 2 characters.'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='onChange filters as you type, onSubmit fires on Enter and onClear on the clear button or Escape.'
        layout='column'
      >
        <Variant label='value + onChange + onSubmit + onClear' stack className='max-w-md'>
          <SearchField
            label='Artwork library'
            placeholder='Search artworks'
            description='Press Enter to submit the query.'
            value={query}
            onChange={setQuery}
            onSubmit={setSubmitted}
            onClear={() => setSubmitted('')}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{query || 'empty'}</Readout>
            <Readout label='submitted'>{submitted || 'nothing yet'}</Readout>
            <Readout label='matches'>
              {matches.length}/{ARTWORKS.length}
              {matches.length > 0 && ` · ${matches.join(', ')}`}
            </Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
