'use client';

import { ArrowUpAZ, ListFilter, Shirt } from 'lucide-react';
import { useState } from 'react';
import type { Key } from 'react-aria-components';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { Readout, Story, Variant } from '../StoryKit';

const PRODUCTS = [
  { id: 'tee', label: 'Classic tee' },
  { id: 'hoodie', label: 'Pullover hoodie' },
  { id: 'mug', label: 'Ceramic mug' },
  { id: 'tote', label: 'Canvas tote bag' },
];

const PROVIDERS = [
  { id: 'printful', label: 'Printful' },
  { id: 'printify', label: 'Printify' },
  { id: 'gelato', label: 'Gelato' },
];

const SORT_OPTIONS = [
  { id: 'name', label: 'Name' },
  { id: 'updated', label: 'Last updated' },
  { id: 'created', label: 'Date created' },
];

const COLORS = [
  { id: 'black', label: 'Black' },
  { id: 'white', label: 'White' },
  { id: 'navy', label: 'Navy' },
  { id: 'heather-grey', label: 'Heather grey' },
  { id: 'forest-green', label: 'Forest green' },
];

const ARTWORKS = Array.from({ length: 300 }, (_, index) => ({
  id: `artwork-${index + 1}`,
  label: `Artwork ${String(index + 1).padStart(3, '0')} — seasonal collection print`,
}));

function optionItems(options: { id: string; label: string }[]) {
  return options.map((option) => (
    <SelectItem key={option.id} id={option.id} textValue={option.label}>
      {option.label}
    </SelectItem>
  ));
}

export default function SelectStories() {
  const [product, setProduct] = useState<Key | null>('hoodie');
  const [colors, setColors] = useState<Key[]>(['black', 'navy']);

  return (
    <>
      <Story
        title='Value and start content'
        description='placeholder shows until something is selected; startContent sits before the value. The select is 200px wide by default; these fill their column with the w-full! class.'
        layout='grid'
      >
        <Variant label='placeholder'>
          <Select className='w-full!' label='Garment color' placeholder='Choose a color'>
            {optionItems(COLORS)}
          </Select>
        </Variant>
        <Variant label='defaultValue'>
          <Select className='w-full!' label='Garment color' defaultValue='navy'>
            {optionItems(COLORS)}
          </Select>
        </Variant>
        <Variant label='startContent'>
          <Select
            className='w-full!'
            label='Product type'
            defaultValue='tee'
            startContent={<Shirt size={16} />}
          >
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
      </Story>

      <Story
        title='Sections'
        description='Open to compare: SelectSection with a title renders a group header; with only an aria-label the groups are split by a divider.'
        layout='grid'
      >
        <Variant label='title'>
          <Select className='w-full!' label='Blank product' placeholder='Choose a product'>
            <SelectSection title='Apparel'>
              <SelectItem id='tee' textValue='Classic tee'>
                Classic tee
              </SelectItem>
              <SelectItem id='hoodie' textValue='Pullover hoodie'>
                Pullover hoodie
              </SelectItem>
              <SelectItem id='tank' textValue='Tank top'>
                Tank top
              </SelectItem>
            </SelectSection>
            <SelectSection title='Drinkware'>
              <SelectItem id='mug' textValue='Ceramic mug'>
                Ceramic mug
              </SelectItem>
              <SelectItem id='tumbler' textValue='Steel tumbler'>
                Steel tumbler
              </SelectItem>
            </SelectSection>
          </Select>
        </Variant>
        <Variant label='aria-label'>
          <Select className='w-full!' label='Blending mode' defaultValue='normal'>
            <SelectSection aria-label='Default'>
              <SelectItem id='normal' textValue='Normal'>
                Normal
              </SelectItem>
            </SelectSection>
            <SelectSection aria-label='Darken'>
              <SelectItem id='multiply' textValue='Multiply'>
                Multiply
              </SelectItem>
              <SelectItem id='darken' textValue='Darken'>
                Darken
              </SelectItem>
            </SelectSection>
            <SelectSection aria-label='Lighten'>
              <SelectItem id='screen' textValue='Screen'>
                Screen
              </SelectItem>
              <SelectItem id='lighten' textValue='Lighten'>
                Lighten
              </SelectItem>
            </SelectSection>
          </Select>
        </Variant>
      </Story>

      <Story
        title='Popover width and virtualization'
        description='Open each to compare: by default the popover grows with long labels, fitTriggerWidth pins it to the trigger and truncates them, virtualized renders only the visible rows of a 300-item list.'
        layout='grid'
      >
        <Variant label='default'>
          <Select className='w-full!' label='Artwork' placeholder='Choose an artwork'>
            {optionItems(ARTWORKS.slice(0, 8))}
          </Select>
        </Variant>
        <Variant label='fitTriggerWidth'>
          <Select
            className='w-full!'
            label='Artwork'
            placeholder='Choose an artwork'
            fitTriggerWidth
          >
            {optionItems(ARTWORKS.slice(0, 8))}
          </Select>
        </Variant>
        <Variant label='virtualized'>
          <Select className='w-full!' label='Artwork' placeholder='Choose an artwork' virtualized>
            {optionItems(ARTWORKS)}
          </Select>
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the trigger.'
        layout='grid'
      >
        <Variant label='label'>
          <Select className='w-full!' label='Product type' placeholder='Choose a product'>
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
        <Variant label='isRequired'>
          <Select
            className='w-full!'
            label='Print provider'
            placeholder='Choose a provider'
            isRequired
          >
            {optionItems(PROVIDERS)}
          </Select>
        </Variant>
        <Variant label='description'>
          <Select
            className='w-full!'
            label='Blank product'
            placeholder='Choose a product'
            description='Decides which mockups are available.'
          >
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='Toolbar selects skip the label and are named with aria-label; renderValue replaces the selected text.'
        layout='grid'
      >
        <Variant label='aria-label'>
          <Select className='w-full!' aria-label='Mockup product' placeholder='All products'>
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
        <Variant label='renderValue'>
          <Select
            className='w-full!'
            aria-label='Sort artworks'
            placeholder='Sort by'
            defaultValue='updated'
            startContent={<ArrowUpAZ size={16} />}
            renderValue={({ selectedText }) => `Sort by: ${selectedText}`}
          >
            {optionItems(SORT_OPTIONS)}
          </Select>
        </Variant>
        <Variant label='renderValue + multiple'>
          <Select
            className='w-full!'
            aria-label='Filter variants by color'
            placeholder='Filter by color'
            selectionMode='multiple'
            defaultValue={['black', 'white']}
            startContent={<ListFilter size={16} />}
            renderValue={({ selectedItems }) =>
              `Filter: ${selectedItems.length} ${selectedItems.length === 1 ? 'color' : 'colors'}`
            }
          >
            {optionItems(COLORS)}
          </Select>
        </Variant>
      </Story>

      <Story
        title='States'
        description='Invalid shows errorMessage under the trigger. Open the last one to see options disabled one by one.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <Select className='w-full!' label='Product type' defaultValue='tee' isDisabled>
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
        <Variant label='Invalid'>
          <Select
            className='w-full!'
            label='Product type'
            placeholder='Choose a product'
            isInvalid
            errorMessage='Select a product to continue.'
          >
            {optionItems(PRODUCTS)}
          </Select>
        </Variant>
        <Variant label='Disabled options'>
          <Select className='w-full!' label='Product type' placeholder='Choose a product'>
            <SelectItem id='tee' textValue='Classic tee'>
              Classic tee
            </SelectItem>
            <SelectItem id='hoodie' textValue='Pullover hoodie' isDisabled>
              Pullover hoodie (out of stock)
            </SelectItem>
            <SelectItem id='mug' textValue='Ceramic mug'>
              Ceramic mug
            </SelectItem>
            <SelectItem id='tote' textValue='Canvas tote bag' isDisabled>
              Canvas tote bag (out of stock)
            </SelectItem>
          </Select>
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange drive the selection from outside. The multiple selection mode keeps the popover open and takes an array value.'
        layout='grid'
      >
        <Variant label='single' stack>
          <Select
            className='w-full!'
            label='Product type'
            placeholder='Choose a product'
            value={product}
            onChange={setProduct}
          >
            {optionItems(PRODUCTS)}
          </Select>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{product ?? 'null'}</Readout>
          </div>
        </Variant>
        <Variant label='multiple' stack>
          <Select
            className='w-full!'
            label='Garment colors'
            placeholder='Choose colors'
            selectionMode='multiple'
            value={colors}
            onChange={setColors}
          >
            {optionItems(COLORS)}
          </Select>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{colors.length > 0 ? colors.join(', ') : '[]'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
