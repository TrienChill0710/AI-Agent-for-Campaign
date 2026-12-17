'use client';

import { useState } from 'react';
import Tabs, { MITab, MITabList, MITabPanel, type TabsProps } from '@/components/system/Tabs/Tabs';
import { Readout, Story, Variant } from '../StoryKit';

const EDITOR_TABS = [
  { id: 'design', label: 'Design', panel: 'Arrange layers, text and images on the artwork.' },
  { id: 'mockups', label: 'Mockups', panel: 'Preview the artwork on 12 product mockups.' },
  { id: 'pricing', label: 'Pricing', panel: 'Set the retail price and margin for each variant.' },
];

const LIBRARY_TABS = [
  { id: 'artworks', label: 'Artworks', panel: '48 artworks ready to use in a campaign.' },
  { id: 'folders', label: 'Folders', panel: '6 folders group your artworks by collection.' },
  { id: 'archived', label: 'Archived', panel: '3 archived artworks are hidden from campaigns.' },
];

const STEP_TABS = [
  { id: 'products', label: 'Products', panel: 'Pick the products this campaign sells.' },
  { id: 'options', label: 'Options', panel: 'Choose what buyers can customize.' },
  { id: 'publish', label: 'Publish', panel: 'Publish the campaign to your store.' },
];

interface TabSetProps extends Omit<TabsProps, 'children'> {
  label: string;
  tabs: typeof EDITOR_TABS;
  disabledTab?: string;
}

function TabSet({ label, tabs, disabledTab, ...props }: TabSetProps) {
  return (
    <Tabs {...props}>
      <MITabList className='self-start' aria-label={label}>
        {tabs.map((tab) => (
          <MITab key={tab.id} id={tab.id} isDisabled={tab.id === disabledTab}>
            {tab.label}
          </MITab>
        ))}
      </MITabList>
      {tabs.map((tab) => (
        <MITabPanel key={tab.id} id={tab.id}>
          {tab.panel}
        </MITabPanel>
      ))}
    </Tabs>
  );
}

export default function TabsStories() {
  const [selectedTab, setSelectedTab] = useState('design');

  return (
    <>
      <Story
        title='Default selection'
        description='Tabs, MITabList, MITab and MITabPanel compose one tab set. The first tab is selected unless defaultSelectedKey names another.'
        layout='grid'
        columns={2}
      >
        <Variant label='default' stack>
          <TabSet label='Campaign editor sections' tabs={EDITOR_TABS} />
        </Variant>
        <Variant label='defaultSelectedKey="pricing"' stack>
          <TabSet
            label='Campaign editor sections, pricing first'
            tabs={EDITOR_TABS}
            defaultSelectedKey='pricing'
          />
        </Variant>
      </Story>

      <Story
        title='Orientation'
        description='vertical stacks the tabs and places the panel beside the list.'
        layout='grid'
        columns={2}
      >
        <Variant label='horizontal' stack>
          <TabSet
            label='Artwork library, horizontal'
            tabs={LIBRARY_TABS}
            orientation='horizontal'
          />
        </Variant>
        <Variant label='vertical' stack>
          <TabSet label='Artwork library, vertical' tabs={LIBRARY_TABS} orientation='vertical' />
        </Variant>
      </Story>

      <Story
        title='States'
        description='isDisabled on one MITab skips that tab; isDisabled on Tabs locks the whole set.'
        layout='grid'
        columns={2}
      >
        <Variant label='Disabled tab' stack>
          <TabSet
            label='Campaign steps with a locked step'
            tabs={STEP_TABS}
            disabledTab='publish'
          />
        </Variant>
        <Variant label='Disabled' stack>
          <TabSet label='Campaign steps, all locked' tabs={STEP_TABS} isDisabled />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='selectedKey and onSelectionChange hold the selection outside the component. Both tab sets share one state, so switching either moves the other.'
        layout='grid'
        columns={2}
      >
        <Variant label='selectedKey + onSelectionChange' stack>
          <TabSet
            label='Controlled campaign editor sections'
            tabs={EDITOR_TABS}
            selectedKey={selectedTab}
            onSelectionChange={(key) => setSelectedTab(String(key))}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{selectedTab}</Readout>
          </div>
        </Variant>
        <Variant label='selectedKey + onSelectionChange + vertical' stack>
          <TabSet
            label='Controlled campaign editor sections, vertical'
            tabs={EDITOR_TABS}
            orientation='vertical'
            selectedKey={selectedTab}
            onSelectionChange={(key) => setSelectedTab(String(key))}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKey'>{selectedTab}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
