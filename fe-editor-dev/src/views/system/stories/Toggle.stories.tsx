'use client';

import { useId, useState } from 'react';
import Text from '@/components/system/Text';
import Toggle from '@/components/system/Toggle/Toggle';
import { Readout, Story, Variant } from '../StoryKit';

interface SettingRowProps {
  label: string;
  description: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  isDisabled?: boolean;
}

function SettingRow({ label, description, isSelected, onChange, isDisabled }: SettingRowProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <div className='flex items-start justify-between gap-4'>
      <div className='flex min-w-0 flex-col gap-1'>
        <Text id={labelId} size='14' weight='medium' color={isDisabled ? 'disabled' : 'foreground'}>
          {label}
        </Text>
        <Text id={descriptionId} size='12' color='muted'>
          {description}
        </Text>
      </div>
      <Toggle
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        isSelected={isSelected}
        onChange={onChange}
        isDisabled={isDisabled}
      />
    </div>
  );
}

export default function ToggleStories() {
  const [isPersonalized, setIsPersonalized] = useState(true);
  const [isRequired, setIsRequired] = useState(false);

  return (
    <>
      <Story
        title='Sizes'
        description='small is 28 by 16px (default), large is 44 by 24px.'
        layout='grid'
      >
        <Variant label='small'>
          <div className='flex h-6 items-center'>
            <Toggle size='small' aria-label='Snap to guides' defaultSelected />
          </div>
        </Variant>
        <Variant label='large'>
          <div className='flex h-6 items-center'>
            <Toggle size='large' aria-label='Snap to canvas' defaultSelected />
          </div>
        </Variant>
      </Story>

      <Story
        title='States'
        description='Top row off, bottom row on. Disabled dims the track; read-only looks active but ignores clicks.'
        layout='grid'
      >
        <Variant label='Off'>
          <Toggle aria-label='Show rulers' />
        </Variant>
        <Variant label='Disabled'>
          <Toggle aria-label='Show grid' isDisabled />
        </Variant>
        <Variant label='Read-only'>
          <Toggle aria-label='Show margins' isReadOnly />
        </Variant>
        <Variant label='On'>
          <Toggle aria-label='Show guides' defaultSelected />
        </Variant>
        <Variant label='Disabled, on'>
          <Toggle aria-label='Show safe area' isDisabled defaultSelected />
        </Variant>
        <Variant label='Read-only, on'>
          <Toggle aria-label='Show bleed area' isReadOnly defaultSelected />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='Toggle renders no label of its own, so pair it with text and name it through aria-labelledby.'
        layout='column'
      >
        <Variant label='isSelected + onChange' stack className='max-w-sm'>
          <div className='flex w-full flex-col gap-4'>
            <SettingRow
              label='Personalize'
              description='Let buyers edit this layer on the product page.'
              isSelected={isPersonalized}
              onChange={setIsPersonalized}
            />
            <SettingRow
              label='Required'
              description='Buyers must fill this in before adding to cart.'
              isSelected={isPersonalized && isRequired}
              onChange={setIsRequired}
              isDisabled={!isPersonalized}
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='personalize'>{isPersonalized ? 'on' : 'off'}</Readout>
            <Readout label='required'>{isPersonalized && isRequired ? 'on' : 'off'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
