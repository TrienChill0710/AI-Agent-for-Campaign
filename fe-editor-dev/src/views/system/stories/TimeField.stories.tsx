'use client';

import { Time } from '@internationalized/date';
import { useState } from 'react';
import TimeField from '@/components/system/TimeField/TimeField';
import { Readout, Story, Variant } from '../StoryKit';

const OPENING = new Time(9, 30);
const CUTOFF = new Time(17, 0);

export default function TimeFieldStories() {
  const [publishTime, setPublishTime] = useState<Time | null>(OPENING);
  const [dropTime, setDropTime] = useState<Time | null>(new Time(18, 0, 30));

  return (
    <>
      <Story
        title='Label and helper text'
        description='label names the field, isRequired adds the asterisk and description puts a hint under the field.'
        layout='grid'
      >
        <Variant label='label'>
          <TimeField label='Publish time' className='w-full!' />
        </Variant>
        <Variant label='isRequired'>
          <TimeField label='Order cutoff' isRequired className='w-full!' />
        </Variant>
        <Variant label='description'>
          <TimeField
            label='Daily sync'
            description='Orders are sent to the printer.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Granularity'
        description='granularity sets the smallest editable segment; minute is the default.'
        layout='grid'
      >
        <Variant label='hour'>
          <TimeField
            label='Reminder hour'
            defaultValue={OPENING}
            granularity='hour'
            className='w-full!'
          />
        </Variant>
        <Variant label='minute'>
          <TimeField
            label='Sale starts'
            defaultValue={OPENING}
            granularity='minute'
            className='w-full!'
          />
        </Variant>
        <Variant label='second'>
          <TimeField
            label='Drop goes live'
            defaultValue={OPENING}
            granularity='second'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Hour cycle'
        description='hourCycle forces 12 or 24 hour time; without it the field follows the locale.'
        layout='grid'
      >
        <Variant label='hourCycle={12}'>
          <TimeField label='Sale ends' defaultValue={CUTOFF} hourCycle={12} className='w-full!' />
        </Variant>
        <Variant label='hourCycle={24}'>
          <TimeField label='Sale ends' defaultValue={CUTOFF} hourCycle={24} className='w-full!' />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled blocks all input, read-only keeps the value focusable, and invalid shows errorMessage under the field.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <TimeField label='Archived at' defaultValue={OPENING} isDisabled className='w-full!' />
        </Variant>
        <Variant label='Read-only'>
          <TimeField label='Published at' defaultValue={OPENING} isReadOnly className='w-full!' />
        </Variant>
        <Variant label='Invalid'>
          <TimeField
            label='Pickup time'
            defaultValue={new Time(22, 15)}
            isInvalid
            errorMessage='Pickup closes at 5:00 PM.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Min and max'
        description='A value outside minValue and maxValue is invalid; without errorMessage the built-in message is shown.'
        layout='grid'
      >
        <Variant label='minValue'>
          <TimeField
            label='Earliest pickup'
            defaultValue={new Time(7, 45)}
            minValue={OPENING}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
        <Variant label='maxValue'>
          <TimeField
            label='Latest pickup'
            defaultValue={new Time(18, 20)}
            maxValue={CUTOFF}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
        <Variant label='minValue + maxValue'>
          <TimeField
            label='Courier slot'
            defaultValue={new Time(13, 0)}
            minValue={OPENING}
            maxValue={CUTOFF}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange hold the time outside the field. Clearing a segment emits null.'
        layout='grid'
      >
        <Variant label='value + onChange' stack>
          <TimeField
            label='Publish at'
            value={publishTime}
            onChange={setPublishTime}
            className='w-full!'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{publishTime ? publishTime.toString() : 'null'}</Readout>
          </div>
        </Variant>
        <Variant label='value + onChange + granularity' stack>
          <TimeField
            label='Drop at'
            value={dropTime}
            onChange={setDropTime}
            granularity='second'
            className='w-full!'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{dropTime ? dropTime.toString() : 'null'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
