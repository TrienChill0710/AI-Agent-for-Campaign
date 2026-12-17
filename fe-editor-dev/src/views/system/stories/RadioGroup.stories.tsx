'use client';

import { useState } from 'react';
import RadioGroup, { Radio } from '@/components/system/RadioGroup/RadioGroup';
import { Readout, Story, Variant } from '../StoryKit';

const FIT_MODES = [
  { value: 'fit', label: 'Fit', hint: 'The whole artwork stays inside the print area.' },
  { value: 'fill', label: 'Fill', hint: 'The artwork covers the print area and may be cropped.' },
  { value: 'stretch', label: 'Stretch', hint: 'The artwork is distorted to match the print area.' },
];

export default function RadioGroupStories() {
  const [fitMode, setFitMode] = useState('fit');
  const activeFitMode = FIT_MODES.find((mode) => mode.value === fitMode);

  return (
    <>
      <Story
        title='Orientation'
        description='Options stack vertically unless orientation is set to horizontal.'
        layout='grid'
      >
        <Variant label='vertical'>
          <RadioGroup label='Print side' defaultValue='front'>
            <Radio value='front'>Front</Radio>
            <Radio value='back'>Back</Radio>
            <Radio value='both'>Front and back</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='horizontal'>
          <RadioGroup label='Paper finish' orientation='horizontal' defaultValue='matte'>
            <Radio value='matte'>Matte</Radio>
            <Radio value='glossy'>Glossy</Radio>
          </RadioGroup>
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the options.'
        layout='grid'
      >
        <Variant label='label'>
          <RadioGroup label='File format' defaultValue='png'>
            <Radio value='png'>PNG</Radio>
            <Radio value='jpg'>JPG</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='isRequired'>
          <RadioGroup label='Color profile' isRequired defaultValue='srgb'>
            <Radio value='srgb'>sRGB</Radio>
            <Radio value='cmyk'>CMYK</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='description'>
          <RadioGroup
            label='Background'
            description='Transparent needs the PNG format.'
            defaultValue='transparent'
          >
            <Radio value='transparent'>Transparent</Radio>
            <Radio value='white'>White</Radio>
          </RadioGroup>
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='When the surrounding UI already names the group, pass aria-label instead of label.'
        layout='grid'
      >
        <Variant label='vertical'>
          <RadioGroup aria-label='Mockup view' defaultValue='front'>
            <Radio value='front'>Front view</Radio>
            <Radio value='back'>Back view</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='horizontal'>
          <RadioGroup aria-label='Measurement unit' orientation='horizontal' defaultValue='in'>
            <Radio value='in'>Inches</Radio>
            <Radio value='cm'>Centimeters</Radio>
          </RadioGroup>
        </Variant>
      </Story>

      <Story
        title='States'
        description='isDisabled works on the whole group or on a single Radio; invalid shows errorMessage under the options.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <RadioGroup label='Campaign visibility' isDisabled defaultValue='public'>
            <Radio value='public'>Public</Radio>
            <Radio value='unlisted'>Unlisted</Radio>
            <Radio value='private'>Private</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='Disabled option'>
          <RadioGroup label='Campaign visibility' defaultValue='public'>
            <Radio value='public'>Public</Radio>
            <Radio value='unlisted'>Unlisted</Radio>
            <Radio value='private' isDisabled>
              Private
            </Radio>
          </RadioGroup>
        </Variant>
        <Variant label='Read-only'>
          <RadioGroup label='Campaign visibility' isReadOnly defaultValue='unlisted'>
            <Radio value='public'>Public</Radio>
            <Radio value='unlisted'>Unlisted</Radio>
            <Radio value='private'>Private</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='Invalid'>
          <RadioGroup label='Campaign visibility' isInvalid errorMessage='Choose a visibility.'>
            <Radio value='public'>Public</Radio>
            <Radio value='unlisted'>Unlisted</Radio>
            <Radio value='private'>Private</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='Invalid, required'>
          <RadioGroup
            label='Campaign visibility'
            isRequired
            isInvalid
            errorMessage='Choose a visibility.'
          >
            <Radio value='public'>Public</Radio>
            <Radio value='unlisted'>Unlisted</Radio>
            <Radio value='private'>Private</Radio>
          </RadioGroup>
        </Variant>
        <Variant label='Invalid, horizontal'>
          <RadioGroup
            label='Paper finish'
            orientation='horizontal'
            isInvalid
            errorMessage='Choose a finish.'
          >
            <Radio value='matte'>Matte</Radio>
            <Radio value='glossy'>Glossy</Radio>
          </RadioGroup>
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange own the selection; here it also drives the description.'
        layout='column'
      >
        <Variant label='value + onChange' stack>
          <RadioGroup
            label='Artwork fit'
            orientation='horizontal'
            description={activeFitMode?.hint}
            value={fitMode}
            onChange={setFitMode}
          >
            {FIT_MODES.map((mode) => (
              <Radio key={mode.value} value={mode.value}>
                {mode.label}
              </Radio>
            ))}
          </RadioGroup>
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{fitMode}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
