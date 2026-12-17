'use client';

import { useState } from 'react';
import Slider, { type SliderTone } from '@/components/system/Slider/Slider';
import { Readout, Story, Variant } from '../StoryKit';

const TONES: SliderTone[] = ['primary', 'amber', 'danger'];

const toNumber = (value: number | number[]) => (Array.isArray(value) ? value[0] : value);

export default function SliderStories() {
  const [opacity, setOpacity] = useState(80);
  const [committedOpacity, setCommittedOpacity] = useState(80);
  const [zoom, setZoom] = useState(100);

  return (
    <>
      <Story
        title='Tones'
        description='The tone recolors the fill and the thumb border. The slider is 200px wide by default.'
        layout='grid'
      >
        {TONES.map((tone) => (
          <Variant key={tone} label={tone}>
            <Slider label='Ink coverage' unit='%' tone={tone} defaultValue={60} />
          </Variant>
        ))}
      </Story>

      <Story
        title='Label and output'
        description='The header shows the label on the left and the live value on the right; unit is appended to the value.'
        layout='grid'
      >
        <Variant label='label'>
          <Slider label='Rotation' defaultValue={45} maxValue={360} />
        </Variant>
        <Variant label='unit'>
          <Slider label='Rotation' unit='°' defaultValue={45} maxValue={360} />
        </Variant>
        <Variant label='showOutput={false}'>
          <Slider label='Rotation' showOutput={false} defaultValue={45} maxValue={360} />
        </Variant>
      </Story>

      <Story
        title='Range and step'
        description='The range is 0 to 100 in steps of 1 unless minValue, maxValue and step say otherwise. Drag to feel the steps.'
        layout='grid'
      >
        <Variant label='default'>
          <Slider label='Opacity' unit='%' defaultValue={75} />
        </Variant>
        <Variant label='minValue + maxValue'>
          <Slider label='Rotation' unit='°' minValue={-180} maxValue={180} defaultValue={30} />
        </Variant>
        <Variant label='step={4}'>
          <Slider
            label='Font size'
            unit='px'
            minValue={8}
            maxValue={200}
            step={4}
            defaultValue={48}
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Read-only shows a value at full strength, disabled dims the control.'
        layout='grid'
      >
        <Variant label='Default'>
          <Slider label='Shadow blur' unit='px' maxValue={40} defaultValue={12} />
        </Variant>
        <Variant label='Disabled'>
          <Slider label='Shadow blur' unit='px' maxValue={40} defaultValue={12} isDisabled />
        </Variant>
        <Variant label='Read-only'>
          <Slider label='Shadow blur' unit='px' maxValue={40} defaultValue={12} isReadOnly />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange track the drag; onChangeEnd fires once on release. Without a label, name the slider with aria-label. Both fill their container with the w-full! class.'
        layout='column'
      >
        <Variant label='value + onChange + onChangeEnd' stack className='max-w-md'>
          <Slider
            className='w-full!'
            label='Layer opacity'
            unit='%'
            value={opacity}
            onChange={(value) => setOpacity(toNumber(value))}
            onChangeEnd={(value) => setCommittedOpacity(toNumber(value))}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{opacity}</Readout>
            <Readout label='committed'>{committedOpacity}</Readout>
          </div>
        </Variant>
        <Variant label='aria-label + showOutput={false}' stack className='max-w-md'>
          <Slider
            className='w-full!'
            aria-label='Canvas zoom'
            showOutput={false}
            minValue={25}
            maxValue={400}
            step={25}
            value={zoom}
            onChange={(value) => setZoom(toNumber(value))}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{zoom}%</Readout>
            <Readout label='range'>25–400%</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
