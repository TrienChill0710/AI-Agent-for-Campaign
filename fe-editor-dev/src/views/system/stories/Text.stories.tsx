'use client';

import clsx from 'clsx';
import type { ComponentProps } from 'react';
import Text from '@/components/system/Text';
import { Story, Variant } from '../StoryKit';

type TextProps = ComponentProps<typeof Text>;
type TextSize = NonNullable<TextProps['size']>;
type TextWeight = NonNullable<TextProps['weight']>;
type TextColor = NonNullable<TextProps['color']>;

const WEIGHTS: TextWeight[] = ['regular', 'medium', 'semibold', 'bold'];
const DISPLAY_WEIGHTS: TextWeight[] = ['semibold', 'bold'];

const BODY_SIZES: { size: TextSize; weights: TextWeight[] }[] = [
  { size: '10', weights: ['regular', 'medium', 'bold'] },
  { size: '12', weights: WEIGHTS },
  { size: '14', weights: WEIGHTS },
  { size: '16', weights: WEIGHTS },
  { size: '18', weights: WEIGHTS },
  { size: '20', weights: WEIGHTS },
  { size: '24', weights: WEIGHTS },
];

const DISPLAY_SIZES: TextSize[] = ['30', '36', '48', '60', '72', '96', '128'];

const COLORS: TextColor[] = [
  'foreground',
  'muted',
  'subtle',
  'disabled',
  'primary',
  'primary-strong',
  'info',
  'success',
  'warning',
  'danger',
  'inverse',
  'inherit',
];

const DEFAULT_CHIP = 'border-(--border-neutral-light) bg-(--background-common-surface)';

const COLOR_CHIP: Partial<Record<TextColor, string>> = {
  inverse: 'border-transparent bg-(--background-neutral-strong)',
  inherit: 'border-transparent bg-(--background-primary-subtle) text-(--content-primary-default)',
};

const SCALE_GRID = 'grid grid-cols-5 items-baseline gap-x-6';

function Caption({ children }: { children: string }) {
  return (
    <Text size='12' mono color='muted'>
      {children}
    </Text>
  );
}

interface ScaleTableProps {
  columns: TextWeight[];
  rows: { size: TextSize; weights: TextWeight[] }[];
  sample: string;
}

function ScaleTable({ columns, rows, sample }: ScaleTableProps) {
  const cell = columns.length === 2 ? 'col-span-2' : undefined;

  return (
    <div className='flex w-full flex-col'>
      <div className={clsx(SCALE_GRID, 'border-b border-(--border-neutral-light) pb-3')}>
        <Caption>size</Caption>
        {columns.map((weight) => (
          <span key={weight} className={cell}>
            <Caption>{weight}</Caption>
          </span>
        ))}
      </div>
      {rows.map(({ size, weights }) => (
        <div
          key={size}
          className={clsx(
            SCALE_GRID,
            'border-b border-(--border-neutral-light) py-4 last:border-b-0',
          )}
        >
          <Caption>{`t${size}`}</Caption>
          {columns.map((weight) => (
            <span key={weight} className={clsx('min-w-0 whitespace-nowrap', cell)}>
              {weights.includes(weight) ? (
                <Text size={size} weight={weight}>
                  {sample}
                </Text>
              ) : (
                <Text size='12' color='subtle'>
                  Not available
                </Text>
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function TextStories() {
  return (
    <>
      <Story
        title='Text sizes'
        description='Sizes 10 to 24 come in every weight, except 10 which has no semibold. Each cell maps to a t{size}-{weight} utility.'
        layout='column'
      >
        <ScaleTable columns={WEIGHTS} rows={BODY_SIZES} sample='Mockup' />
      </Story>

      <Story
        title='Display sizes'
        description='Sizes 30 and up only exist in semibold and bold. Regular and medium are a no-op at these sizes.'
        layout='column'
      >
        <ScaleTable
          columns={DISPLAY_WEIGHTS}
          rows={DISPLAY_SIZES.map((size) => ({ size, weights: DISPLAY_WEIGHTS }))}
          sample='Aa'
        />
      </Story>

      <Story
        title='Mono'
        description='The mono flag switches to DM Mono. It only applies to size 12 regular and is ignored for any other combination.'
      >
        <Variant label='mono'>
          <Text size='12' mono>
            4500 × 5400 px · 300 dpi
          </Text>
        </Variant>
        <Variant label='mono={false}'>
          <Text size='12'>4500 × 5400 px · 300 dpi</Text>
        </Variant>
        <Variant label='mono + size="14"'>
          <Text size='14' mono>
            4500 × 5400 px · 300 dpi
          </Text>
        </Variant>
      </Story>

      <Story
        title='Colors'
        description='Each color maps to a content token. Inverse is meant for dark surfaces, and inherit takes the color of its parent.'
        layout='grid'
        columns={4}
      >
        {COLORS.map((color) => (
          <Variant key={color} label={color}>
            <span
              className={clsx('rounded-lg border px-3 py-2', COLOR_CHIP[color] ?? DEFAULT_CHIP)}
            >
              <Text size='14' weight='medium' color={color}>
                Print-ready artwork
              </Text>
            </span>
          </Variant>
        ))}
      </Story>

      <Story
        title='Rendered element'
        description='Text renders a span by default. The as prop swaps the element without changing the look.'
        layout='grid'
        columns={2}
      >
        <Variant label='as="h2"'>
          <Text as='h2' size='20' weight='semibold'>
            Summer tees 2026
          </Text>
        </Variant>
        <Variant label='as="p"'>
          <Text as='p' size='14' color='muted'>
            Twelve products share this artwork. Edits apply to every mockup in the campaign.
          </Text>
        </Variant>
        <Variant label='default'>
          <Text as='p' size='14' color='muted'>
            Last synced{' '}
            <Text weight='medium' color='foreground'>
              2 hours ago
            </Text>{' '}
            to your store.
          </Text>
        </Variant>
        <Variant label='as="label"'>
          <Text as='label' size='12' weight='medium' color='muted'>
            Campaign name
          </Text>
        </Variant>
      </Story>
    </>
  );
}
