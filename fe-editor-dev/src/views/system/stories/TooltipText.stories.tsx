'use client';

import { Folder } from 'lucide-react';
import { useState } from 'react';
import type { TooltipPlacement } from '@/components/system/Tooltip/Tooltip';
import TooltipText from '@/components/system/TooltipText/TooltipText';
import { Readout, Story, Variant } from '../StoryKit';

const PLACEMENTS: TooltipPlacement[] = ['top', 'right', 'bottom', 'left'];

const BOX =
  'flex h-10 w-full items-center rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface) px-3';

const LONG_NAME = 'Summer sunset tee — front print, final version for the holiday campaign';

const TYPOGRAPHY = [
  { caption: '12 semibold', className: 't12-semibold text-(--content-neutral-strong)' },
  { caption: '14 semibold', className: 't14-semibold text-(--content-neutral-strong)' },
  { caption: '14 regular, muted', className: 't14-regular text-(--content-neutral-medium)' },
  { caption: '16 medium, primary', className: 't16-medium text-(--content-primary-default)' },
];

const FOLDERS = [
  {
    key: 'summer',
    name: 'Summer collection 2026 — approved artworks for the storefront',
    count: 24,
  },
  { key: 'holiday', name: 'Holiday designs', count: 12 },
  { key: 'archive', name: 'Archived mockups from the previous print provider', count: 58 },
];

export default function TooltipTextStories() {
  const [folderKey, setFolderKey] = useState('holiday');
  const [pressCount, setPressCount] = useState(0);

  return (
    <>
      <Story
        title='Truncation'
        description='The text takes the width of its container and is cut with an ellipsis. The tooltip only appears when the text is actually truncated; hover or focus both to compare.'
        layout='grid'
        columns={4}
      >
        <Variant label='Fits'>
          <div className={BOX}>
            <TooltipText
              text='Summer sunset tee'
              placement='bottom'
              className='t14-medium text-(--content-neutral-strong)'
            />
          </div>
        </Variant>
        <Variant label='Truncated'>
          <div className={BOX}>
            <TooltipText
              text={LONG_NAME}
              placement='bottom'
              className='t14-medium text-(--content-neutral-strong)'
            />
          </div>
        </Variant>
      </Story>

      <Story
        title='Placement'
        description='placement is passed on to the tooltip; top is the default.'
        layout='grid'
        columns={2}
      >
        {PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement}>
            <div className='flex w-full justify-center'>
              <div className='w-32'>
                <div className={BOX}>
                  <TooltipText
                    text={`${LONG_NAME} (${placement})`}
                    placement={placement}
                    className='t14-medium text-(--content-neutral-strong)'
                  />
                </div>
              </div>
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Typography'
        description='The component has no type style of its own: className sets the size, weight and color of the text.'
        layout='grid'
        columns={4}
      >
        {TYPOGRAPHY.map((item) => (
          <Variant key={item.caption} label={item.caption}>
            <div className={BOX}>
              <TooltipText
                text={`${LONG_NAME} (${item.caption})`}
                placement='bottom'
                className={item.className}
              />
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Interactive'
        description='The text is a button. onPress makes a truncated name selectable, and triggerClassName styles the button, here with a pointer cursor.'
      >
        <Variant label='onPress + triggerClassName' stack>
          <ul className='flex w-72 flex-col rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-2'>
            {FOLDERS.map((folder) => (
              <li
                key={folder.key}
                className={
                  folder.key === folderKey
                    ? 'flex items-center gap-3 rounded-lg bg-(--background-neutral-light) px-2 py-2'
                    : 'flex items-center gap-3 rounded-lg px-2 py-2'
                }
              >
                <Folder
                  size={16}
                  className='shrink-0 text-(--content-neutral-medium)'
                  aria-hidden='true'
                />
                <div className='min-w-0 flex-1'>
                  <TooltipText
                    text={folder.name}
                    placement='bottom'
                    triggerClassName='cursor-pointer'
                    className='t14-semibold text-(--content-neutral-strong)'
                    onPress={() => {
                      setFolderKey(folder.key);
                      setPressCount((count) => count + 1);
                    }}
                  />
                  <p className='t12-regular mt-0.5 text-(--content-neutral-medium)'>
                    {folder.count} artworks
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className='flex flex-wrap gap-2'>
            <Readout label='selected'>{folderKey}</Readout>
            <Readout label='presses'>{pressCount}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
