'use client';

import { useState } from 'react';
import Checkbox, { CheckboxGroup } from '@/components/system/Checkbox/Checkbox';
import Text from '@/components/system/Text';
import { Readout, Story, Variant } from '../StoryKit';

const PRINT_AREAS = [
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
  { value: 'left-sleeve', label: 'Left sleeve' },
  { value: 'right-sleeve', label: 'Right sleeve' },
];

export default function CheckboxStories() {
  const [printAreas, setPrintAreas] = useState<string[]>(['front']);
  const isAllSelected = printAreas.length === PRINT_AREAS.length;

  return (
    <>
      <Story
        title='Sizes'
        description='The box is 18px by default and 24px at the large size.'
        layout='grid'
      >
        <Variant label='default'>
          <div className='flex h-6 items-center'>
            <Checkbox defaultSelected>Show safe area</Checkbox>
          </div>
        </Variant>
        <Variant label='large'>
          <div className='flex h-6 items-center'>
            <Checkbox size='large' defaultSelected>
              Show bleed area
            </Checkbox>
          </div>
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='children can be any node, here a label with a helper line; contentClassName styles the wrapper around it.'
        layout='grid'
      >
        <Variant label='Unselected'>
          <Checkbox contentClassName='flex flex-col'>
            <Text as='span' size='14' weight='medium'>
              Publish to storefront
            </Text>
            <Text as='span' size='12' color='muted'>
              Goes live right after saving.
            </Text>
          </Checkbox>
        </Variant>
        <Variant label='Selected'>
          <Checkbox defaultSelected contentClassName='flex flex-col'>
            <Text as='span' size='14' weight='medium'>
              Allow personalization
            </Text>
            <Text as='span' size='12' color='muted'>
              Buyers can replace the text.
            </Text>
          </Checkbox>
        </Variant>
        <Variant label='Disabled'>
          <Checkbox isDisabled contentClassName='flex flex-col'>
            <Text as='span' size='14' weight='medium'>
              Print on both sides
            </Text>
            <Text as='span' size='12' color='muted'>
              Not available for this product.
            </Text>
          </Checkbox>
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='Without children only the box renders, so name it with aria-label, for example in a table row.'
        layout='grid'
      >
        <Variant label='default'>
          <div className='flex h-6 items-center'>
            <Checkbox aria-label='Select artwork' defaultSelected />
          </div>
        </Variant>
        <Variant label='large'>
          <div className='flex h-6 items-center'>
            <Checkbox size='large' aria-label='Select mockup' defaultSelected />
          </div>
        </Variant>
      </Story>

      <Story
        title='States'
        description='Indeterminate marks a partial selection; read-only keeps the value but ignores clicks.'
        layout='grid'
      >
        <Variant label='Unselected'>
          <Checkbox>Include mockups</Checkbox>
        </Variant>
        <Variant label='Selected'>
          <Checkbox defaultSelected>Include artworks</Checkbox>
        </Variant>
        <Variant label='Indeterminate'>
          <Checkbox isIndeterminate isReadOnly>
            All print areas
          </Checkbox>
        </Variant>
        <Variant label='Read-only'>
          <Checkbox isReadOnly defaultSelected>
            Print-ready file attached
          </Checkbox>
        </Variant>
        <Variant label='Disabled'>
          <Checkbox isDisabled>Include back print</Checkbox>
        </Variant>
        <Variant label='Disabled, selected'>
          <Checkbox isDisabled defaultSelected>
            Include front print
          </Checkbox>
        </Variant>
      </Story>

      <Story
        title='Checkbox group'
        description='CheckboxGroup adds a shared label, helper text and an error message.'
        layout='grid'
      >
        <Variant label='Default'>
          <CheckboxGroup
            label='Export formats'
            description='One file per format.'
            defaultValue={['png']}
          >
            <Checkbox value='png'>PNG</Checkbox>
            <Checkbox value='jpg'>JPG</Checkbox>
            <Checkbox value='pdf'>PDF</Checkbox>
          </CheckboxGroup>
        </Variant>
        <Variant label='Invalid'>
          <CheckboxGroup
            label='Sales channels'
            isInvalid
            errorMessage='Select at least one channel.'
          >
            <Checkbox value='store'>Store</Checkbox>
            <Checkbox value='etsy'>Etsy</Checkbox>
            <Checkbox value='ebay'>eBay</Checkbox>
          </CheckboxGroup>
        </Variant>
        <Variant label='Disabled'>
          <CheckboxGroup
            label='Product colors'
            description='Locked after publishing.'
            isDisabled
            defaultValue={['white', 'black']}
          >
            <Checkbox value='white'>White</Checkbox>
            <Checkbox value='black'>Black</Checkbox>
            <Checkbox value='navy'>Navy</Checkbox>
          </CheckboxGroup>
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='A parent checkbox mirrors the group and turns indeterminate on a partial selection.'
        layout='column'
      >
        <Variant label='isSelected + isIndeterminate + onChange' stack>
          <Checkbox
            isSelected={isAllSelected}
            isIndeterminate={printAreas.length > 0 && !isAllSelected}
            onChange={(isSelected) =>
              setPrintAreas(isSelected ? PRINT_AREAS.map((area) => area.value) : [])
            }
          >
            All print areas
          </Checkbox>
          <CheckboxGroup aria-label='Print areas' value={printAreas} onChange={setPrintAreas}>
            {PRINT_AREAS.map((area) => (
              <Checkbox key={area.value} value={area.value}>
                {area.label}
              </Checkbox>
            ))}
          </CheckboxGroup>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{printAreas.length > 0 ? printAreas.join(', ') : '[]'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
