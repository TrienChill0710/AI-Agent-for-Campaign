'use client';

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  type LucideIcon,
  Underline,
} from 'lucide-react';
import { useState } from 'react';
import ToolbarItem, { type ToolbarItemSize } from '@/components/system/ToolbarItem/ToolbarItem';
import { Readout, Story, Variant } from '../StoryKit';

const SIZES: ToolbarItemSize[] = ['small', 'medium'];

const VARIANT_WIDTH = 'w-36';

type TextStyle = 'bold' | 'italic' | 'underline';
type TextAlign = 'left' | 'center' | 'right';

const TEXT_STYLES: { id: TextStyle; label: string; Icon: LucideIcon }[] = [
  { id: 'bold', label: 'Bold', Icon: Bold },
  { id: 'italic', label: 'Italic', Icon: Italic },
  { id: 'underline', label: 'Underline', Icon: Underline },
];

const TEXT_ALIGNS: { id: TextAlign; label: string; Icon: LucideIcon }[] = [
  { id: 'left', label: 'Align left', Icon: AlignLeft },
  { id: 'center', label: 'Align center', Icon: AlignCenter },
  { id: 'right', label: 'Align right', Icon: AlignRight },
];

export default function ToolbarItemStories() {
  const [styles, setStyles] = useState<TextStyle[]>(['bold']);
  const [align, setAlign] = useState<TextAlign>('left');

  const toggleStyle = (id: TextStyle, isSelected: boolean) =>
    setStyles((current) => (isSelected ? [...current, id] : current.filter((item) => item !== id)));

  return (
    <>
      <Story
        title='Sizes'
        description='Small is 24px with a 16px icon (default); medium is 36px with a 20px icon. The icon is scaled to fit.'
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size} className={VARIANT_WIDTH}>
            <div className='flex size-9 items-center justify-center'>
              <ToolbarItem size={size} aria-label={`Bold, ${size}`}>
                <Bold />
              </ToolbarItem>
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='States'
        description='A toggle button: selected items take the primary tint, disabled items are dimmed.'
      >
        <Variant label='Default' className={VARIANT_WIDTH}>
          <ToolbarItem size='medium' aria-label='Bold'>
            <Bold />
          </ToolbarItem>
        </Variant>
        <Variant label='Selected' className={VARIANT_WIDTH}>
          <ToolbarItem size='medium' aria-label='Bold, selected' defaultSelected>
            <Bold />
          </ToolbarItem>
        </Variant>
        <Variant label='Disabled' className={VARIANT_WIDTH}>
          <ToolbarItem size='medium' aria-label='Bold, disabled' isDisabled>
            <Bold />
          </ToolbarItem>
        </Variant>
        <Variant label='Disabled, selected' className={VARIANT_WIDTH}>
          <ToolbarItem
            size='medium'
            aria-label='Bold, disabled and selected'
            defaultSelected
            isDisabled
          >
            <Bold />
          </ToolbarItem>
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='Controlled with isSelected and onChange: text styles toggle independently, alignment behaves as a single choice.'
      >
        <Variant label='isSelected + onChange' stack>
          <div className='flex items-center gap-1 rounded-full border border-(--border-neutral-medium) bg-(--background-common-surface) p-1'>
            {TEXT_STYLES.map(({ id, label, Icon }) => (
              <ToolbarItem
                key={id}
                size='medium'
                aria-label={label}
                isSelected={styles.includes(id)}
                onChange={(isSelected) => toggleStyle(id, isSelected)}
              >
                <Icon />
              </ToolbarItem>
            ))}
            <span aria-hidden='true' className='mx-1 h-5 w-px bg-(--border-neutral-medium)' />
            {TEXT_ALIGNS.map(({ id, label, Icon }) => (
              <ToolbarItem
                key={id}
                size='medium'
                aria-label={label}
                isSelected={align === id}
                onChange={() => setAlign(id)}
              >
                <Icon />
              </ToolbarItem>
            ))}
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='styles'>{styles.length > 0 ? styles.join(', ') : 'none'}</Readout>
            <Readout label='align'>{align}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
