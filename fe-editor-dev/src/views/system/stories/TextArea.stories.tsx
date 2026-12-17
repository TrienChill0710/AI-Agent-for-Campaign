'use client';

import { useState } from 'react';
import TextArea from '@/components/system/TextArea/TextArea';
import { Readout, Story, Variant } from '../StoryKit';

const DESCRIPTION_LIMIT = 160;

export default function TextAreaStories() {
  const [description, setDescription] = useState(
    'Soft cotton tee with a retro sunset print on the front.',
  );
  const isDescriptionTooLong = description.length > DESCRIPTION_LIMIT;

  return (
    <>
      <Story
        title='Rows'
        description='rows sets the initial height (3 by default); the minimum height is 80px.'
        layout='grid'
      >
        <Variant label='default'>
          <TextArea label='Product description' placeholder='Describe the product' />
        </Variant>
        <Variant label='rows={5}'>
          <TextArea label='Product description' placeholder='Describe the product' rows={5} />
        </Variant>
        <Variant label='rows={8}'>
          <TextArea label='Product description' placeholder='Describe the product' rows={8} />
        </Variant>
      </Story>

      <Story
        title='Resize'
        description='Controls which edges of the field the user can drag; vertical is the default.'
        layout='grid'
      >
        <Variant label='none'>
          <TextArea label='Seller note' placeholder='Add a note' resize='none' />
        </Variant>
        <Variant label='vertical'>
          <TextArea label='Seller note' placeholder='Add a note' resize='vertical' />
        </Variant>
        <Variant label='both'>
          <TextArea label='Seller note' placeholder='Add a note' resize='both' />
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the field.'
        layout='grid'
      >
        <Variant label='label'>
          <TextArea label='Seller note' placeholder='Add a note for your team' />
        </Variant>
        <Variant label='isRequired'>
          <TextArea label='Product description' placeholder='Describe the product' isRequired />
        </Variant>
        <Variant label='description'>
          <TextArea
            label='Care instructions'
            placeholder='Machine wash cold'
            description='Shown under the size chart.'
          />
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='Omit label and pass aria-label instead.'
        layout='grid'
      >
        <Variant label='placeholder'>
          <TextArea aria-label='Seller note' placeholder='Add a note for your team' />
        </Variant>
        <Variant label='defaultValue'>
          <TextArea
            aria-label='Print instructions'
            defaultValue='Center the artwork 8 cm below the collar.'
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled dims the field, read-only keeps the value on a muted background and invalid shows errorMessage under the field.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <TextArea
            label='Product description'
            defaultValue='Soft cotton tee with a retro sunset print.'
            isDisabled
          />
        </Variant>
        <Variant label='Read-only'>
          <TextArea
            label='Care instructions'
            defaultValue='Machine wash cold. Do not iron the print.'
            isReadOnly
          />
        </Variant>
        <Variant label='Invalid'>
          <TextArea
            label='Product description'
            defaultValue='Tee'
            isInvalid
            errorMessage='Write at least 20 characters.'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange drive the field; isInvalid turns on past 160 characters.'
        layout='column'
      >
        <Variant label='value + onChange' stack className='max-w-md'>
          <TextArea
            label='Product description'
            placeholder='Describe the product'
            description='Shown on the product page.'
            rows={4}
            value={description}
            onChange={setDescription}
            isInvalid={isDescriptionTooLong}
            errorMessage={`Keep the description under ${DESCRIPTION_LIMIT} characters.`}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='length'>
              {description.length}/{DESCRIPTION_LIMIT}
            </Readout>
            <Readout label='isInvalid'>{String(isDescriptionTooLong)}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
