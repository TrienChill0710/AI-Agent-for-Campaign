'use client';

import { Dot, Slash } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { BreadcrumbItem, Breadcrumbs } from '@/components/system/Breadcrumbs/Breadcrumbs';
import Button from '@/components/system/Button/Button';
import { Readout, Story, Variant } from '../StoryKit';

const FOLDER_TRAIL = ['Artwork', 'Holiday 2026', 'Christmas sweaters', 'Reindeer pattern'];
const MOCKUP_TRAIL = ['Mockups', 'Drinkware', 'Ceramic mug 11oz'];

interface TrailProps {
  items: string[];
  separator?: ReactNode;
  disabledItem?: string;
}

function Trail({ items, separator, disabledItem }: TrailProps) {
  const [lastClicked, setLastClicked] = useState('none');

  return (
    <>
      <Breadcrumbs>
        {items.map((item, index) =>
          index === items.length - 1 ? (
            <BreadcrumbItem key={item}>{item}</BreadcrumbItem>
          ) : (
            <BreadcrumbItem
              key={item}
              separator={separator}
              isDisabled={item === disabledItem}
              onClick={() => setLastClicked(item)}
            >
              {item}
            </BreadcrumbItem>
          ),
        )}
      </Breadcrumbs>
      <div className='flex flex-wrap gap-2'>
        <Readout label='last clicked'>{lastClicked}</Readout>
      </div>
    </>
  );
}

export default function BreadcrumbsStories() {
  const [depth, setDepth] = useState(FOLDER_TRAIL.length);

  return (
    <>
      <Story
        title='Levels'
        description='The last item is the current page: it is rendered strong and is not interactive. Earlier items are links; click one to see onClick fire.'
        layout='column'
      >
        <Variant label='2 levels' stack>
          <Trail items={['Artwork', 'Holiday 2026']} />
        </Variant>
        <Variant label='4 levels' stack>
          <Trail items={['Campaigns', 'Summer sale', 'Products', 'Classic unisex tee']} />
        </Variant>
      </Story>

      <Story
        title='Separator'
        description='Each BreadcrumbItem takes its own separator node; the default is a 14px chevron.'
        layout='column'
      >
        <Variant label='default' stack>
          <Trail items={MOCKUP_TRAIL} />
        </Variant>
        <Variant label='separator={<Slash size={14} />}' stack>
          <Trail items={MOCKUP_TRAIL} separator={<Slash size={14} />} />
        </Variant>
        <Variant label='separator={<Dot size={14} />}' stack>
          <Trail items={MOCKUP_TRAIL} separator={<Dot size={14} />} />
        </Variant>
      </Story>

      <Story
        title='States'
        description='isDisabled dims one item and blocks pointer input. A current page that does not fit truncates with an ellipsis instead of wrapping.'
        layout='column'
      >
        <Variant label='Disabled' stack>
          <Trail
            items={['Library', 'Shared with me', 'Vintage badges']}
            disabledItem='Shared with me'
          />
        </Variant>
        <Variant label='Truncated' stack className='max-w-md'>
          <Trail
            items={[
              'Artwork',
              'Personalized family name sign with custom established date and birth flowers',
            ]}
          />
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='Click a parent folder to go back up the trail, then reset to open the deepest folder again.'
        layout='column'
      >
        <Variant label='onClick' stack>
          <Breadcrumbs>
            {FOLDER_TRAIL.slice(0, depth).map((folder, index) => (
              <BreadcrumbItem key={folder} onClick={() => setDepth(index + 1)}>
                {folder}
              </BreadcrumbItem>
            ))}
          </Breadcrumbs>
          <div className='flex flex-wrap items-center gap-2'>
            <Readout label='current folder'>{FOLDER_TRAIL[depth - 1]}</Readout>
            <Button
              variant='outline'
              color='neutral'
              size='small'
              isDisabled={depth === FOLDER_TRAIL.length}
              onPress={() => setDepth(FOLDER_TRAIL.length)}
            >
              Reset trail
            </Button>
          </div>
        </Variant>
      </Story>
    </>
  );
}
