'use client';

import { CalendarDate, isWeekend } from '@internationalized/date';
import { useState } from 'react';
import type { DateValue } from 'react-aria-components';
import DatePicker from '@/components/system/DatePicker/DatePicker';
import { Readout, Story, Variant } from '../StoryKit';

const LAUNCH_DAY = new CalendarDate(2026, 11, 19);
const WINDOW_START = new CalendarDate(2026, 11, 9);
const WINDOW_END = new CalendarDate(2026, 11, 27);

const isWeekendDay = (date: DateValue) => isWeekend(date, 'en-US');

export default function DatePickerStories() {
  const [launchDate, setLaunchDate] = useState<CalendarDate | null>(LAUNCH_DAY);
  const [filterDate, setFilterDate] = useState<CalendarDate | null>(LAUNCH_DAY);
  const [orderDate, setOrderDate] = useState<CalendarDate | null>(LAUNCH_DAY);

  return (
    <>
      <Story
        title='Label and helper text'
        description='label names the field, isRequired adds the asterisk and description puts a hint under the field.'
        layout='grid'
      >
        <Variant label='label'>
          <DatePicker label='Launch date' className='w-full!' />
        </Variant>
        <Variant label='isRequired'>
          <DatePicker label='Order deadline' isRequired className='w-full!' />
        </Variant>
        <Variant label='description'>
          <DatePicker
            label='Restock date'
            description='Blanks arrive at the print partner.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Without a visible label'
        description='For toolbars and filters; pass aria-label. With isClearable and a controlled value, hovering a filled field swaps the calendar icon for a clear button.'
        layout='grid'
      >
        <Variant label='aria-label'>
          <DatePicker aria-label='Filter mockups by date' className='w-full!' />
        </Variant>
        <Variant label='aria-label + isClearable'>
          <DatePicker
            aria-label='Filter campaigns by date'
            value={filterDate}
            onChange={setFilterDate}
            isClearable
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled blocks all input, read-only keeps the value focusable, and invalid shows errorMessage under the field.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <DatePicker
            label='Archived on'
            defaultValue={LAUNCH_DAY}
            isDisabled
            className='w-full!'
          />
        </Variant>
        <Variant label='Read-only'>
          <DatePicker
            label='Published on'
            defaultValue={LAUNCH_DAY}
            isReadOnly
            className='w-full!'
          />
        </Variant>
        <Variant label='Invalid'>
          <DatePicker
            label='Sale start'
            defaultValue={LAUNCH_DAY}
            isInvalid
            errorMessage='Start must be before the end date.'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Available dates'
        description='Open the calendar: dates outside minValue and maxValue, or matched by isDateUnavailable, are dimmed and cannot be picked. A typed value past maxValue is invalid.'
        layout='grid'
      >
        <Variant label='minValue + maxValue'>
          <DatePicker
            label='Promotion date'
            defaultValue={LAUNCH_DAY}
            minValue={WINDOW_START}
            maxValue={WINDOW_END}
            className='w-full!'
          />
        </Variant>
        <Variant label='isDateUnavailable'>
          <DatePicker
            label='Fulfillment date'
            defaultValue={LAUNCH_DAY}
            isDateUnavailable={isWeekendDay}
            className='w-full!'
          />
        </Variant>
        <Variant label='maxValue'>
          <DatePicker
            label='Delivery date'
            defaultValue={new CalendarDate(2026, 12, 4)}
            maxValue={WINDOW_END}
            validationBehavior='aria'
            className='w-full!'
          />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='value and onChange hold the date outside the field. Clearing a segment, or pressing the clear button, emits null.'
        layout='grid'
      >
        <Variant label='value + onChange' stack>
          <DatePicker
            label='Campaign launch'
            value={launchDate}
            onChange={setLaunchDate}
            className='w-full!'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{launchDate ? launchDate.toString() : 'null'}</Readout>
          </div>
        </Variant>
        <Variant label='value + onChange + isClearable' stack>
          <DatePicker
            label='Order date'
            value={orderDate}
            onChange={setOrderDate}
            isClearable
            className='w-full!'
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{orderDate ? orderDate.toString() : 'null'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
