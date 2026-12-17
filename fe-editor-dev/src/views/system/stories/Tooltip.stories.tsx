'use client';

import { RefreshCw } from 'lucide-react';
import Button from '@/components/system/Button/Button';
import IconButton from '@/components/system/IconButton/IconButton';
import Tooltip, {
  type TooltipPlacement,
  type TooltipSize,
} from '@/components/system/Tooltip/Tooltip';
import { Story, Variant } from '../StoryKit';

const SIZES: TooltipSize[] = ['small', 'medium'];
const PLACEMENTS: TooltipPlacement[] = ['top', 'right', 'bottom', 'left'];
const OFFSETS = [0, 16];

function Trigger({ children }: { children: string }) {
  return (
    <Button variant='outline' color='neutral' size='medium'>
      {children}
    </Button>
  );
}

export default function TooltipStories() {
  return (
    <>
      <Story
        title='Sizes'
        description='small is the default. medium uses 14px type with a border and is used in order details.'
        layout='grid'
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size}>
            <Tooltip content='Regenerate mockup' size={size} placement='bottom'>
              <Trigger>{`Show ${size} tooltip`}</Trigger>
            </Tooltip>
          </Variant>
        ))}
      </Story>

      <Story
        title='Placement'
        description='Hover or focus a button. top is the default; the tooltip flips when it would leave the window.'
        layout='grid'
        columns={2}
      >
        {PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement}>
            <div className='flex w-full justify-center'>
              <Tooltip content='Duplicate' placement={placement}>
                <Trigger>{`Show ${placement} tooltip`}</Trigger>
              </Tooltip>
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Content'
        description='content takes any node. Text wraps at 200px.'
        layout='grid'
      >
        <Variant label='Short text'>
          <Tooltip content='Download' placement='bottom'>
            <Trigger>Show short tooltip</Trigger>
          </Tooltip>
        </Variant>
        <Variant label='Long text'>
          <Tooltip
            content='This artwork is used in 2 published campaigns, so it cannot be deleted.'
            placement='bottom'
          >
            <Trigger>Show long tooltip</Trigger>
          </Tooltip>
        </Variant>
        <Variant label='Node'>
          <Tooltip
            placement='bottom'
            content={
              <span className='flex items-center gap-2'>
                Duplicate
                <span className='opacity-60'>⌘D</span>
              </span>
            }
          >
            <Trigger>Show node tooltip</Trigger>
          </Tooltip>
        </Variant>
      </Story>

      <Story
        title='Offset and delay'
        description='offset is the gap to the trigger in pixels. delay (300ms by default) is how long the pointer rests before the tooltip opens.'
        layout='grid'
      >
        {OFFSETS.map((offset) => (
          <Variant key={offset} label={`offset={${offset}}`}>
            <Tooltip content='Export as PNG' offset={offset} placement='bottom'>
              <Trigger>{`Show ${offset}px tooltip`}</Trigger>
            </Tooltip>
          </Variant>
        ))}
        <Variant label='delay={0}'>
          <Tooltip content='Export as PNG' delay={0} placement='bottom'>
            <Trigger>Show instant tooltip</Trigger>
          </Tooltip>
        </Variant>
      </Story>

      <Story
        title='Triggers'
        description='Any focusable system control works as a trigger. IconButton also has its own tooltip prop for the common case.'
        layout='grid'
      >
        <Variant label='Button'>
          <Tooltip content='Publish to your store' placement='bottom'>
            <Trigger>Show button tooltip</Trigger>
          </Tooltip>
        </Variant>
        <Variant label='IconButton'>
          <Tooltip content='Regenerate' placement='bottom'>
            <IconButton size='40' icon={<RefreshCw size={20} />} aria-label='Regenerate mockup' />
          </Tooltip>
        </Variant>
      </Story>

      <Story
        title='States'
        description='isDisabled keeps the trigger usable but never shows the tooltip. TooltipText uses it to show a tooltip only when its text is truncated.'
        layout='grid'
      >
        <Variant label='default'>
          <Tooltip content='Archive campaign' placement='bottom'>
            <Trigger>Show enabled tooltip</Trigger>
          </Tooltip>
        </Variant>
        <Variant label='Disabled'>
          <Tooltip content='Archive campaign' placement='bottom' isDisabled>
            <Trigger>Show no tooltip</Trigger>
          </Tooltip>
        </Variant>
      </Story>
    </>
  );
}
