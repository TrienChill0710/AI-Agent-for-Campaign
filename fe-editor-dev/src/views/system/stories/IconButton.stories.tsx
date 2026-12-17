'use client';

import { Copy, Download, Heart, Settings, Trash2 } from 'lucide-react';
import { useState } from 'react';
import IconButton, { type IconButtonSize } from '@/components/system/IconButton/IconButton';
import type { TooltipPlacement } from '@/components/system/Tooltip/Tooltip';
import { Readout, Story, Variant } from '../StoryKit';

const SIZES: { size: IconButtonSize; iconSize: number }[] = [
  { size: '16', iconSize: 12 },
  { size: '24', iconSize: 16 },
  { size: '32', iconSize: 16 },
  { size: '40', iconSize: 24 },
  { size: '48', iconSize: 24 },
];

const PLACEMENTS: TooltipPlacement[] = ['top', 'bottom', 'left', 'right'];

const VARIANT_WIDTH = 'w-24';

export default function IconButtonStories() {
  const [isFavorite, setIsFavorite] = useState(false);
  const [downloads, setDownloads] = useState(0);

  return (
    <>
      <Story
        title='Sizes'
        description='Container size in pixels; 32 is the default. Size the icon to match: 12 for 16, 16 for 24 and 32, 24 for 40 and 48.'
      >
        {SIZES.map(({ size, iconSize }) => (
          <Variant key={size} label={size} className={VARIANT_WIDTH}>
            <div className='flex size-12 items-center justify-center'>
              <IconButton
                size={size}
                icon={<Settings size={iconSize} />}
                aria-label={`Mockup settings, size ${size}`}
              />
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Tooltip'
        description='Hover each button. tooltip doubles as the accessible name and tooltipPlacement defaults to bottom; without a tooltip pass aria-label.'
      >
        {PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement} className={VARIANT_WIDTH}>
            <div className='flex size-12 items-center justify-center'>
              <IconButton
                icon={<Copy size={16} />}
                tooltip={`Duplicate artwork, tooltip on the ${placement}`}
                tooltipPlacement={placement}
              />
            </div>
          </Variant>
        ))}
      </Story>

      <Story title='States' description='isDisabled mutes the icon and blocks presses.'>
        <Variant label='Default' className={VARIANT_WIDTH}>
          <div className='flex size-12 items-center justify-center'>
            <IconButton icon={<Trash2 size={16} />} aria-label='Delete mockup' />
          </div>
        </Variant>
        <Variant label='Disabled' className={VARIANT_WIDTH}>
          <div className='flex size-12 items-center justify-center'>
            <IconButton
              icon={<Trash2 size={16} />}
              aria-label='Delete archived mockup'
              isDisabled
            />
          </div>
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='onPress drives local state; the tooltip follows the current state.'
      >
        <Variant label='onPress' stack>
          <div className='flex items-center gap-4'>
            <IconButton
              size='40'
              icon={<Heart size={24} fill={isFavorite ? 'currentColor' : 'none'} />}
              tooltip={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              onPress={() => setIsFavorite((value) => !value)}
            />
            <IconButton
              size='40'
              icon={<Download size={24} />}
              tooltip='Download mockup'
              onPress={() => setDownloads((count) => count + 1)}
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='favorite'>{String(isFavorite)}</Readout>
            <Readout label='downloads'>{downloads}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
