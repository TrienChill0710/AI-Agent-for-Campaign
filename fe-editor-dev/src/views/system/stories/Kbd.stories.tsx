'use client';

import Kbd from '@/components/system/Kbd/Kbd';
import Text from '@/components/system/Text';
import { Story, Variant } from '../StoryKit';

const KEY_NAMES = [
  'cmd',
  'ctrl',
  'option',
  'shift',
  'enter',
  'delete',
  'esc',
  'tab',
  'capslock',
  'space',
  'up',
  'down',
  'left',
  'right',
  'pageup',
  'pagedown',
  'home',
  'end',
  'fn',
  'win',
];

const SHORTCUTS: { action: string; keys: string[] }[] = [
  { action: 'Undo', keys: ['cmd', 'Z'] },
  { action: 'Redo', keys: ['cmd', 'shift', 'Z'] },
  { action: 'Duplicate layer', keys: ['cmd', 'D'] },
  { action: 'Bring forward', keys: ['cmd', ']'] },
  { action: 'Delete layer', keys: ['delete'] },
];

export default function KbdStories() {
  return (
    <>
      <Story
        title='Keys'
        description='Pass key names in keys. Known names render as symbols; anything else is shown as written.'
        layout='grid'
        columns={4}
      >
        <Variant label='One key'>
          <Kbd keys={['enter']} />
        </Variant>
        <Variant label='Two keys'>
          <Kbd keys={['cmd', 'S']} />
        </Variant>
        <Variant label='Three keys'>
          <Kbd keys={['cmd', 'shift', 'P']} />
        </Variant>
        <Variant label='Literal key'>
          <Kbd keys={['F2']} />
        </Variant>
      </Story>

      <Story
        title='With label'
        description='Children render as a label after the keys, or on their own when keys is omitted.'
        layout='grid'
        columns={4}
      >
        <Variant label='keys + children'>
          <Kbd keys={['cmd', 'S']}>Save artwork</Kbd>
        </Variant>
        <Variant label='children'>
          <Kbd>Space</Kbd>
        </Variant>
      </Story>

      <Story
        title='Key symbols'
        description='Every name with a symbol. Names are case-insensitive, and command, control, alt, backspace and escape are aliases.'
      >
        {KEY_NAMES.map((name) => (
          <Variant key={name} label={name} className='w-20'>
            <Kbd keys={[name]} />
          </Variant>
        ))}
      </Story>

      <Story
        title='In context'
        description='Inline in a sentence, and right-aligned in a shortcut list.'
        layout='grid'
        columns={2}
      >
        <Variant label='Inline'>
          <Text as='p' size='14' color='muted'>
            Hold <Kbd keys={['shift']} /> while dragging to keep the layer on one axis, or press{' '}
            <Kbd keys={['cmd', 'G']} /> to group the selection.
          </Text>
        </Variant>
        <Variant label='Shortcut list'>
          <ul className='flex w-full flex-col gap-3'>
            {SHORTCUTS.map((shortcut) => (
              <li key={shortcut.action} className='flex items-center justify-between gap-4'>
                <Text size='14'>{shortcut.action}</Text>
                <Kbd keys={shortcut.keys} />
              </li>
            ))}
          </ul>
        </Variant>
      </Story>
    </>
  );
}
