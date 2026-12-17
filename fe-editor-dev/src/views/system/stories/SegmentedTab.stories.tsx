'use client';

import { useState } from 'react';
import SegmentedTab, {
  type SegmentedTabItem,
  type SegmentedTabSize,
} from '@/components/system/SegmentedTab/SegmentedTab';
import Text from '@/components/system/Text';
import { Readout, Story, Variant } from '../StoryKit';

const SIZES: SegmentedTabSize[] = ['small', 'medium'];

const PANEL_TABS: SegmentedTabItem[] = [
  { id: 'design', label: 'Design' },
  { id: 'layers', label: 'Layers' },
  { id: 'personalize', label: 'Personalize' },
];

const FILL_MODES: SegmentedTabItem[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
];

const DEVICE_COPY: Record<string, string> = {
  desktop: 'The option form sits beside the gallery.',
  mobile: 'The option form sits below the gallery.',
};

const DEVICE_TABS: SegmentedTabItem[] = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'mobile', label: 'Mobile' },
].map((item) => ({
  ...item,
  panel: (
    <Text as='p' size='14' color='muted' className='pt-4'>
      {DEVICE_COPY[item.id]}
    </Text>
  ),
}));

export default function SegmentedTabStories() {
  const [fillMode, setFillMode] = useState('gradient');

  return (
    <>
      <Story
        title='Sizes'
        description='size sets the control height and type size; medium is the default and small is used inside editor panels.'
        layout='grid'
        columns={2}
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size}>
            <SegmentedTab items={PANEL_TABS} size={size} aria-label={`Editor panel, ${size}`} />
          </Variant>
        ))}
      </Story>

      <Story
        title='Default selection'
        description='The first item is selected unless defaultSelectedKey names another. Items with a panel render it below the control.'
        layout='grid'
        columns={2}
      >
        <Variant label='default'>
          <SegmentedTab
            items={DEVICE_TABS}
            className='flex flex-col items-start'
            aria-label='Storefront preview device'
          />
        </Variant>
        <Variant label='defaultSelectedKey="mobile"'>
          <SegmentedTab
            items={DEVICE_TABS}
            defaultSelectedKey='mobile'
            className='flex flex-col items-start'
            aria-label='Storefront preview device, mobile first'
          />
        </Variant>
      </Story>

      <Story
        title='Full width'
        description='fullWidth stretches the control to its container and gives every segment the same width.'
        layout='grid'
        columns={2}
      >
        <Variant label='default'>
          <SegmentedTab items={PANEL_TABS} size='small' aria-label='Editor panel, hugging' />
        </Variant>
        <Variant label='fullWidth'>
          <SegmentedTab
            items={PANEL_TABS}
            size='small'
            fullWidth
            className='w-full'
            aria-label='Editor panel, full width'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='selectedKey and onSelectionChange hold the selection outside the component. Both controls share one state, so switching either moves the other.'
        layout='grid'
        columns={2}
      >
        <Variant label='selectedKey + onSelectionChange' stack>
          <SegmentedTab
            items={FILL_MODES}
            selectedKey={fillMode}
            onSelectionChange={setFillMode}
            aria-label='Text fill mode'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{fillMode}</Readout>
          </div>
        </Variant>
        <Variant label='selectedKey + onSelectionChange + small' stack>
          <SegmentedTab
            items={FILL_MODES}
            size='small'
            selectedKey={fillMode}
            onSelectionChange={setFillMode}
            aria-label='Text fill mode, small'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{fillMode}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
