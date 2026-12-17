'use client';

import Badge, { type BadgeState } from '@/components/system/Badge/Badge';
import Text from '@/components/system/Text';
import { Story, Variant } from '../StoryKit';

const STATES: BadgeState[] = ['active', 'paused', 'draft', 'danger', 'info'];

const CUSTOM_LABELS: Record<BadgeState, string> = {
  active: 'Published',
  paused: 'Syncing to store',
  draft: 'Archived',
  danger: 'Payment overdue',
  info: 'Connected',
};

const CAMPAIGNS: { name: string; products: string; state: BadgeState; label: string }[] = [
  { name: 'Summer tees 2026', products: '12 products', state: 'active', label: 'Published' },
  { name: 'Pet portrait mugs', products: '4 products', state: 'paused', label: 'Paused' },
  { name: 'Holiday star maps', products: '7 products', state: 'draft', label: 'Draft' },
  { name: 'Retro tote bags', products: '3 products', state: 'danger', label: 'Sync failed' },
];

export default function BadgeStories() {
  return (
    <>
      <Story
        title='States'
        description='Each state has its own color and a default label. active is the default.'
        layout='grid'
        columns={4}
      >
        {STATES.map((state) => (
          <Variant key={state} label={state}>
            <Badge state={state} />
          </Variant>
        ))}
      </Story>

      <Story
        title='Custom label'
        description='label replaces the default text and keeps the state color.'
        layout='grid'
        columns={4}
      >
        {STATES.map((state) => (
          <Variant key={state} label={state}>
            <Badge state={state} label={CUSTOM_LABELS[state]} />
          </Variant>
        ))}
      </Story>

      <Story
        title='In context'
        description='The status column of a campaign list, one badge per row.'
        layout='grid'
        columns={2}
      >
        <Variant label='Campaign list'>
          <ul className='flex w-full flex-col divide-y divide-(--border-neutral-light) rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface)'>
            {CAMPAIGNS.map((campaign) => (
              <li key={campaign.name} className='flex items-center justify-between gap-4 px-4 py-3'>
                <span className='flex min-w-0 flex-col'>
                  <Text size='14' weight='medium' className='truncate'>
                    {campaign.name}
                  </Text>
                  <Text size='12' color='muted'>
                    {campaign.products}
                  </Text>
                </span>
                <Badge state={campaign.state} label={campaign.label} />
              </li>
            ))}
          </ul>
        </Variant>
      </Story>
    </>
  );
}
