'use client';

import { Globe, Link, Mail, Percent, Search } from 'lucide-react';
import { useState } from 'react';
import TextField from '@/components/system/TextField/TextField';
import { Readout, Story, Variant } from '../StoryKit';

const SKU_PATTERN = /^[A-Z0-9-]+$/;

export default function TextFieldStories() {
  const [sku, setSku] = useState('TEE-BLK-M');
  const isSkuInvalid = sku.length > 0 && !SKU_PATTERN.test(sku);

  return (
    <>
      <Story
        title='Sizes'
        description='Field height: xs 36px, small 40px (default), medium 44px.'
        layout='grid'
      >
        <Variant label='xs'>
          <TextField size='xs' label='Layer name' placeholder='Front print' />
        </Variant>
        <Variant label='small'>
          <TextField size='small' label='Layer name' placeholder='Front print' />
        </Variant>
        <Variant label='medium'>
          <TextField size='medium' label='Layer name' placeholder='Front print' />
        </Variant>
      </Story>

      <Story
        title='Icons'
        description='leftIcon and rightIcon render decorative icons in 16px slots; they are not buttons.'
        layout='grid'
      >
        <Variant label='leftIcon'>
          <TextField
            label='Contact email'
            type='email'
            placeholder='seller@example.com'
            leftIcon={<Mail />}
          />
        </Variant>
        <Variant label='rightIcon'>
          <TextField label='Discount' placeholder='10' rightIcon={<Percent />} />
        </Variant>
        <Variant label='leftIcon + rightIcon'>
          <TextField
            label='Preview link'
            defaultValue='makeit.app/p/summer-tee'
            leftIcon={<Link />}
            rightIcon={<Globe />}
          />
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the field.'
        layout='grid'
      >
        <Variant label='label'>
          <TextField label='Artwork name' placeholder='Retro sunset' />
        </Variant>
        <Variant label='isRequired'>
          <TextField label='Campaign title' placeholder='Summer tee collection' isRequired />
        </Variant>
        <Variant label='description'>
          <TextField
            label='Product SKU'
            placeholder='TEE-BLK-M'
            description='Shown on the packing slip.'
          />
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='Omit label and pass aria-label instead, for compact toolbars and filters.'
        layout='grid'
      >
        <Variant label='placeholder'>
          <TextField aria-label='Artwork name' placeholder='Artwork name' />
        </Variant>
        <Variant label='defaultValue'>
          <TextField aria-label='Layer name' defaultValue='Front print' />
        </Variant>
        <Variant label='leftIcon'>
          <TextField
            aria-label='Search campaigns'
            placeholder='Search campaigns'
            leftIcon={<Search />}
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled dims the field, read-only keeps the value on a muted background and invalid shows errorMessage under the field.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <TextField label='Campaign title' defaultValue='Summer tee collection' isDisabled />
        </Variant>
        <Variant label='Read-only'>
          <TextField label='Campaign ID' defaultValue='CMP-2048' isReadOnly />
        </Variant>
        <Variant label='Invalid'>
          <TextField
            label='Contact email'
            defaultValue='seller@example'
            isInvalid
            errorMessage='Enter a valid email address.'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange drive the field; isInvalid is derived from the value, so type a space or a lowercase letter to see the error under the description.'
        layout='column'
      >
        <Variant label='value + onChange' stack className='max-w-md'>
          <TextField
            label='Product SKU'
            placeholder='TEE-BLK-M'
            description='Uppercase letters, numbers and dashes.'
            value={sku}
            onChange={setSku}
            isInvalid={isSkuInvalid}
            errorMessage='Remove spaces and lowercase letters.'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{sku || 'empty'}</Readout>
            <Readout label='isInvalid'>{String(isSkuInvalid)}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
