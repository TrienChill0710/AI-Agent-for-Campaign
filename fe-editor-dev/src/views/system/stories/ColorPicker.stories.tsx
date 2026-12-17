'use client';

import { useId, useState } from 'react';
import ColorPicker, { type ColorPickerProps } from '@/components/system/ColorPicker/ColorPicker';
import Text from '@/components/system/Text';
import { Readout, Story, Variant } from '../StoryKit';

const GARMENT_COLORS = ['#E5E7EB', '#64748B', '#B91C1C', '#1D4ED8', '#15803D', '#F59E0B'];

const RECENT_COLORS = [
  '#64748B',
  '#94A3B8',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#14B8A6',
  '#3B82F6',
  '#6366F1',
  '#A855F7',
  '#EC4899',
  '#F43F5E',
  '#78716C',
  '#D6D3D1',
  '#FDE68A',
  '#BBF7D0',
];

interface ColorFieldProps extends Omit<ColorPickerProps, 'value' | 'onChange' | 'labelId'> {
  label: string;
  initialValue: string;
}

function ColorField({ label, initialValue, ...props }: ColorFieldProps) {
  const labelId = useId();
  const [value, setValue] = useState(initialValue);

  return (
    <div className='flex items-center gap-3'>
      <Text id={labelId} size='14' color={props.disabled ? 'disabled' : 'foreground'}>
        {label}
      </Text>
      <ColorPicker {...props} labelId={labelId} value={value} onChange={setValue} />
    </div>
  );
}

export default function ColorPickerStories() {
  const buttonLabelId = useId();
  const [buttonColor, setButtonColor] = useState('#1D4ED8');

  return (
    <>
      <Story
        title='Trigger'
        description='The trigger shows a swatch and the hex value. Hide the text for a swatch-only trigger and name it through labelId.'
        layout='grid'
      >
        <Variant label='default'>
          <ColorField label='Text color' initialValue='#7C3AED' />
        </Variant>
        <Variant label='showText={false}'>
          <ColorField label='Stroke color' initialValue='#B91C1C' showText={false} />
        </Variant>
      </Story>

      <Story
        title='Preset colors'
        description='Open each picker to compare the preset rows under the hex field.'
        layout='grid'
      >
        <Variant label='default'>
          <ColorField label='Fill' initialValue='#1890FF' />
        </Variant>
        <Variant label='presetColors'>
          <ColorField label='Garment' initialValue='#B91C1C' presetColors={GARMENT_COLORS} />
        </Variant>
        <Variant label='presetColors={[]}'>
          <ColorField label='Stroke' initialValue='#15803D' presetColors={[]} />
        </Variant>
      </Story>

      <Story
        title='Popover options'
        description='Open each picker: swatchLabel adds a heading above the presets, swatchColumns fixes the column count and showEyedropper adds a screen color picker in browsers with the EyeDropper API, such as Chrome and Edge.'
        layout='grid'
      >
        <Variant label='swatchLabel'>
          <ColorField
            label='Background'
            initialValue='#3B82F6'
            presetColors={RECENT_COLORS}
            swatchLabel='Recently used'
          />
        </Variant>
        <Variant label='swatchColumns={8}'>
          <ColorField
            label='Glow color'
            initialValue='#A855F7'
            presetColors={RECENT_COLORS}
            swatchColumns={8}
          />
        </Variant>
        <Variant label='showEyedropper'>
          <ColorField label='Shadow color' initialValue='#64748B' showEyedropper />
        </Variant>
      </Story>

      <Story
        title='States'
        description='disabled dims the trigger and keeps the popover closed.'
        layout='grid'
      >
        <Variant label='Default'>
          <ColorField label='Outline' initialValue='#F59E0B' />
        </Variant>
        <Variant label='Disabled'>
          <ColorField label='Outline' initialValue='#F59E0B' disabled />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='The value is a hex string owned by the parent. It updates while dragging, on a preset click and when the hex field is committed.'
        layout='column'
      >
        <Variant label='value + onChange' stack>
          <div className='flex items-center gap-3'>
            <Text id={buttonLabelId} size='14'>
              Button background
            </Text>
            <ColorPicker
              labelId={buttonLabelId}
              value={buttonColor}
              onChange={setButtonColor}
              presetColors={RECENT_COLORS}
              swatchLabel='Recently used'
              showEyedropper
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{buttonColor}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
