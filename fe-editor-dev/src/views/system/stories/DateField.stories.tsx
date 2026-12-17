'use client';

import { CalendarDate, CalendarDateTime } from '@internationalized/date';
import { useState } from 'react';
import DateField from '@/components/system/DateField/DateField';
import { Readout, Story, Variant } from '../StoryKit';

const LAUNCH_DAY = new CalendarDate(2026, 11, 19);
const LAUNCH_TIME = new CalendarDateTime(2026, 11, 19, 9, 30);
const WINDOW_START = new CalendarDate(2026, 11, 1);
const WINDOW_END = new CalendarDate(2026, 11, 30);

export default function DateFieldStories() {
  const [shipDate, setShipDate] = useState<CalendarDate | null>(LAUNCH_DAY);

  return (
    <>
      <Story
        title='Granularity'
        description='The segments follow granularity (day by default); hourCycle switches the time between 12 and 24 hours.'
        layout='grid'
      >
        <Variant label='day'>
          <DateField label='Publish date' defaultValue={LAUNCH_DAY} className='w-full!' />
        </Variant>
        <Variant label='minute'>
          <DateField
            label='Publish at'
            defaultValue={LAUNCH_TIME}
            granularity='minute'
            className='w-full!'
          />
        </Variant>
        <Variant label='minute + hourCycle={24}'>
          <DateField
            label='Sale ends at'
            defaultValue={LAUNCH_TIME}
            granularity='minute'
            hourCycle={24}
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
          <DateField
            label='Earliest print date'
            defaultValue={new CalendarDate(2026, 10, 28)}
            minValue={WINDOW_START}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
        <Variant label='maxValue'>
          <DateField
            label='Latest delivery date'
            defaultValue={new CalendarDate(2026, 12, 4)}
            maxValue={WINDOW_END}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
        <Variant label='minValue + maxValue'>
          <DateField
            label='Promotion date'
            defaultValue={LAUNCH_DAY}
            minValue={WINDOW_START}
            maxValue={WINDOW_END}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Label and helper text'
        description='isRequired adds the asterisk; description renders under the field. An empty field shows the segment placeholders.'
        layout='grid'
      >
        <Variant label='label'>
          <DateField label='Launch date' className='w-full!' />
        </Variant>
        <Variant label='isRequired'>
          <DateField label='Order deadline' isRequired className='w-full!' />
        </Variant>
        <Variant label='description'>
          <DateField
            label='Restock date'
            description='Blanks arrive at the print partner.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled dims the field, read-only keeps the value but locks the segments and invalid shows errorMessage under the field.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <DateField label='Archived on' defaultValue={LAUNCH_DAY} isDisabled className='w-full!' />
        </Variant>
        <Variant label='Read-only'>
          <DateField
            label='Published on'
            defaultValue={LAUNCH_DAY}
            isReadOnly
            className='w-full!'
          />
        </Variant>
        <Variant label='Invalid'>
          <DateField
            label='Sale start'
            defaultValue={LAUNCH_DAY}
            isInvalid
            errorMessage='Must be before the end date.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='onChange fires when every segment holds a value; clearing all segments emits null. A partly cleared field keeps the last complete value.'
        layout='column'
      >
        <Variant label='value + onChange' stack className='max-w-md'>
          <DateField
            label='Ship by'
            description='Type or use the arrow keys in each segment.'
            value={shipDate}
            onChange={setShipDate}
            className='w-full!'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{shipDate ? shipDate.toString() : 'null'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
