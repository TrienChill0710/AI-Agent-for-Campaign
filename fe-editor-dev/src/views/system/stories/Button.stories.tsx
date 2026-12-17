'use client';

import { ArrowRight, Download, Upload } from 'lucide-react';
import { useState } from 'react';
import Button, {
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from '@/components/system/Button/Button';
import { Readout, Story, Variant } from '../StoryKit';

const SIZES: ButtonSize[] = ['small', 'medium', 'large'];
const VARIANTS: ButtonVariant[] = ['fill', 'outline', 'ghost'];
const COLORS: ButtonColor[] = ['primary', 'neutral'];

const VARIANT_LABELS: Record<ButtonVariant, string> = {
  fill: 'Publish campaign',
  outline: 'Save draft',
  ghost: 'Cancel',
};

const CENTER_LINE = 'flex h-10 items-center';

export default function ButtonStories() {
  const [savedCount, setSavedCount] = useState(0);
  const [isDirty, setIsDirty] = useState(true);

  return (
    <>
      <Story
        title='Sizes'
        description='Heights are 32, 40 and 48px; large is the default.'
        layout='grid'
      >
        {SIZES.map((size) => (
          <Variant key={size} label={size}>
            <div className='flex h-12 items-center'>
              <Button size={size}>Save artwork</Button>
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Variants and colors'
        description='Three variants in two colors. Ghost has no container, so it suits secondary actions.'
        layout='grid'
      >
        {COLORS.flatMap((color) =>
          VARIANTS.map((variant) => (
            <Variant key={`${variant}-${color}`} label={`${variant} + ${color}`}>
              <div className={CENTER_LINE}>
                <Button variant={variant} color={color} size='medium'>
                  {VARIANT_LABELS[variant]}
                </Button>
              </div>
            </Variant>
          )),
        )}
      </Story>

      <Story
        title='Icons'
        description='icon sets the side and iconElement supplies the icon; pass both. Size the icon 16, 20 or 24px for small, medium and large.'
        layout='grid'
      >
        <Variant label='left'>
          <div className={CENTER_LINE}>
            <Button size='medium' icon='left' iconElement={<Upload size={20} />}>
              Upload artwork
            </Button>
          </div>
        </Variant>
        <Variant label='right'>
          <div className={CENTER_LINE}>
            <Button size='medium' icon='right' iconElement={<ArrowRight size={20} />}>
              Next step
            </Button>
          </div>
        </Variant>
        <Variant label='left + ghost'>
          <div className={CENTER_LINE}>
            <Button
              size='medium'
              variant='ghost'
              color='neutral'
              icon='left'
              iconElement={<Download size={20} />}
            >
              Download mockup
            </Button>
          </div>
        </Variant>
      </Story>

      <Story
        title='Disabled'
        description='isDisabled mutes every variant the same way in both colors and blocks presses.'
        layout='grid'
      >
        {VARIANTS.map((variant) => (
          <Variant key={variant} label={variant}>
            <div className={CENTER_LINE}>
              <Button variant={variant} size='medium' isDisabled>
                {VARIANT_LABELS[variant]}
              </Button>
            </div>
          </Variant>
        ))}
      </Story>

      <Story
        title='Full width'
        description='wrapperClassName replaces the default inline-flex wrapper and className stretches the button itself.'
        layout='column'
      >
        <Variant label='wrapperClassName + className' fill>
          <Button size='medium' wrapperClassName='flex w-full' className='w-full'>
            Add to artwork
          </Button>
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='onPress drives local state; the primary action disables itself once there is nothing left to save.'
        layout='column'
      >
        <Variant label='onPress' stack>
          <div className='flex items-center gap-4'>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              onPress={() => setIsDirty(true)}
            >
              Edit artwork
            </Button>
            <Button
              size='medium'
              isDisabled={!isDirty}
              onPress={() => {
                setSavedCount((count) => count + 1);
                setIsDirty(false);
              }}
            >
              Save changes
            </Button>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Readout label='status'>{isDirty ? 'unsaved changes' : 'saved'}</Readout>
            <Readout label='saves'>{savedCount}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
