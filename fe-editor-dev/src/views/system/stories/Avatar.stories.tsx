'use client';

import { Store } from 'lucide-react';
import Avatar, { AvatarGroup, type AvatarSize } from '@/components/system/Avatar/Avatar';
import Text from '@/components/system/Text';
import { Story, Variant } from '../StoryKit';

const SIZES: AvatarSize[] = ['sm', 'md', 'lg'];
const GROUP_SIZES: AvatarSize[] = ['md', 'lg'];
const PORTRAIT_SRC = '/images/home/artwork.png';
const SIZE_BOX = 'flex h-12 items-center';

const TEAM = ['Mai Tran', 'Leo Park', 'Ana Silva', 'Noah Kim', 'Ivy Chen', 'Omar Haddad'];

const MEMBERS = [
  { name: 'Mai Tran', role: 'Owner', src: PORTRAIT_SRC },
  { name: 'Leo Park', role: 'Designer', src: undefined },
  { name: 'Ana Silva', role: 'Fulfillment', src: undefined },
];

const CAMPAIGNS = [
  { name: 'Summer tees 2026', detail: '12 products', editors: 4 },
  { name: 'Pet portrait mugs', detail: '4 products', editors: 2 },
  { name: 'Holiday star maps', detail: '7 products', editors: 6 },
];

function teamAvatars(size: AvatarSize, count = TEAM.length) {
  return TEAM.slice(0, count).map((name) => <Avatar key={name} name={name} size={size} />);
}

export default function AvatarStories() {
  return (
    <>
      <Story
        title='Sizes'
        description='size sets the diameter: 28, 36 or 48px. md is the default.'
        layout='grid'
        columns={4}
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size}>
            <span className={SIZE_BOX}>
              <Avatar size={size} src={PORTRAIT_SRC} alt={`Mai Tran, ${size} portrait`} />
            </span>
          </Variant>
        ))}
      </Story>

      <Story
        title='Content'
        description='An image wins when src loads. Otherwise the avatar shows the fallback node, then up to two initials from name, then a user icon.'
        layout='grid'
        columns={4}
      >
        <Variant label='src'>
          <Avatar src={PORTRAIT_SRC} alt='Mai Tran portrait' />
        </Variant>
        <Variant label='name'>
          <Avatar name='Ana Silva' />
        </Variant>
        <Variant label='fallback'>
          <Avatar alt='Demo store' fallback={<Store size={18} />} />
        </Variant>
        <Variant label='default'>
          <Avatar />
        </Variant>
      </Story>

      <Story
        title='Avatar group'
        description='AvatarGroup overlaps its children. With max, the extra avatars collapse into a counter.'
        layout='grid'
        columns={4}
      >
        <Variant label='default'>
          <AvatarGroup>{teamAvatars('md', 4)}</AvatarGroup>
        </Variant>
        <Variant label='max={3}'>
          <AvatarGroup max={3}>{teamAvatars('md')}</AvatarGroup>
        </Variant>
        <Variant label='max={5}'>
          <AvatarGroup max={5}>{teamAvatars('md')}</AvatarGroup>
        </Variant>
      </Story>

      <Story
        title='Avatar group sizes'
        description='The group size only styles the counter, so pass the same size to every Avatar inside.'
        layout='grid'
        columns={4}
      >
        {GROUP_SIZES.map((size) => (
          <Variant key={size} label={size}>
            <span className={SIZE_BOX}>
              <AvatarGroup max={3} size={size}>
                {teamAvatars(size)}
              </AvatarGroup>
            </span>
          </Variant>
        ))}
      </Story>

      <Story
        title='In context'
        description='A single avatar next to a name, and a group summarizing who edits a campaign.'
        layout='grid'
        columns={2}
      >
        <Variant label='Members list'>
          <ul className='flex w-full flex-col gap-4'>
            {MEMBERS.map((member) => (
              <li key={member.name} className='flex items-center gap-3'>
                <Avatar src={member.src} name={member.name} />
                <span className='flex min-w-0 flex-col'>
                  <Text size='14' weight='medium'>
                    {member.name}
                  </Text>
                  <Text size='12' color='muted'>
                    {member.role}
                  </Text>
                </span>
              </li>
            ))}
          </ul>
        </Variant>
        <Variant label='Campaign editors'>
          <ul className='flex w-full flex-col gap-4'>
            {CAMPAIGNS.map((campaign) => (
              <li key={campaign.name} className='flex items-center justify-between gap-3'>
                <span className='flex min-w-0 flex-col'>
                  <Text size='14' weight='medium'>
                    {campaign.name}
                  </Text>
                  <Text size='12' color='muted'>
                    {campaign.detail}
                  </Text>
                </span>
                <AvatarGroup max={3}>{teamAvatars('md', campaign.editors)}</AvatarGroup>
              </li>
            ))}
          </ul>
        </Variant>
      </Story>
    </>
  );
}
