'use client';

import { useState } from 'react';
import PillTab, { type PillTabItem, type PillTabSize } from '@/components/system/PillTab/PillTab';
import Text from '@/components/system/Text';
import { Readout, Story, Variant } from '../StoryKit';

const SIZES: PillTabSize[] = ['small', 'medium'];

const PRODUCT_FILTERS: PillTabItem[] = [
  { id: 'all', label: 'All products' },
  { id: 'apparel', label: 'Apparel' },
  { id: 'drinkware', label: 'Drinkware' },
];

const CATEGORY_FILTERS: PillTabItem[] = [
  { id: 't-shirts', label: 'T-shirts' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'sweatshirts', label: 'Sweatshirts' },
  { id: 'tank-tops', label: 'Tank tops' },
  { id: 'mugs', label: 'Mugs' },
  { id: 'tumblers', label: 'Tumblers' },
  { id: 'posters', label: 'Posters' },
  { id: 'framed-prints', label: 'Framed prints' },
  { id: 'tote-bags', label: 'Tote bags' },
  { id: 'phone-cases', label: 'Phone cases' },
  { id: 'stickers', label: 'Stickers' },
  { id: 'blankets', label: 'Blankets' },
  { id: 'pillows', label: 'Pillows' },
  { id: 'canvas-prints', label: 'Canvas prints' },
  { id: 'notebooks', label: 'Notebooks' },
  { id: 'aprons', label: 'Aprons' },
];

const PANEL_COPY: Record<string, string> = {
  active: '8 campaigns are live in your store.',
  draft: '3 drafts are waiting for mockups.',
  archived: '14 campaigns were archived this year.',
};

const CAMPAIGN_STATUS: PillTabItem[] = [
  { id: 'active', label: 'Active' },
  { id: 'draft', label: 'Draft' },
  { id: 'archived', label: 'Archived' },
].map((item) => ({
  ...item,
  panel: (
    <Text as='p' size='14' color='muted' className='pt-4'>
      {PANEL_COPY[item.id]}
    </Text>
  ),
}));

export default function PillTabStories() {
  const [filter, setFilter] = useState('apparel');

  return (
    <>
      <Story
        title='Sizes'
        description='size sets the pill height and type size; medium is the default.'
        layout='grid'
        columns={2}
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size}>
            <PillTab items={PRODUCT_FILTERS} size={size} />
          </Variant>
        ))}
      </Story>

      <Story
        title='Default selection'
        description='The first item is selected unless defaultSelectedKey names another. Items with a panel render it below the list.'
        layout='grid'
        columns={2}
      >
        <Variant label='default'>
          <PillTab items={CAMPAIGN_STATUS} />
        </Variant>
        <Variant label='defaultSelectedKey="archived"'>
          <PillTab items={CAMPAIGN_STATUS} defaultSelectedKey='archived' />
        </Variant>
      </Story>

      <Story
        title='Wrapping'
        description='Pills wrap onto new lines when the list is wider than its container.'
        layout='column'
      >
        <Variant label='16 items'>
          <PillTab items={CATEGORY_FILTERS} size='small' />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='selectedKey and onSelectionChange hold the selection outside the component. Both lists share one state, so picking in either moves the other.'
        layout='grid'
        columns={2}
      >
        <Variant label='selectedKey + onSelectionChange' stack>
          <PillTab items={PRODUCT_FILTERS} selectedKey={filter} onSelectionChange={setFilter} />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{filter}</Readout>
          </div>
        </Variant>
        <Variant label='selectedKey + onSelectionChange + small' stack>
          <PillTab
            items={PRODUCT_FILTERS}
            size='small'
            selectedKey={filter}
            onSelectionChange={setFilter}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{filter}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
