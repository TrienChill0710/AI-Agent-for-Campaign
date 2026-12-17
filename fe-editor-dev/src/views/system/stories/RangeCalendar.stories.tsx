'use client';

import { CalendarDate, isWeekend } from '@internationalized/date';
import { useState } from 'react';
import type { DateValue } from 'react-aria-components';
import RangeCalendar from '@/components/system/RangeCalendar/RangeCalendar';
import { Readout, Story, Variant } from '../StoryKit';

const SALE_RANGE = { start: new CalendarDate(2026, 12, 8), end: new CalendarDate(2026, 12, 17) };
const WEEKDAY_RANGE = { start: new CalendarDate(2026, 12, 7), end: new CalendarDate(2026, 12, 11) };
const WINDOW_START = new CalendarDate(2026, 12, 3);
const WINDOW_END = new CalendarDate(2026, 12, 23);

const isWeekendDay = (date: DateValue) => isWeekend(date, 'en-US');

export default function RangeCalendarStories() {
  const [campaignRange, setCampaignRange] = useState(SALE_RANGE);

  return (
    <>
      <Story
        title='Week start'
        description='firstDayOfWeek overrides the first day of the locale. Nothing is selected here: defaultFocusedValue picks the month that opens.'
      >
        <Variant label='sun'>
          <RangeCalendar
            aria-label='Order export period, week starts on Sunday'
            defaultFocusedValue={SALE_RANGE.start}
            firstDayOfWeek='sun'
          />
        </Variant>
        <Variant label='mon'>
          <RangeCalendar
            aria-label='Restock period, week starts on Monday'
            defaultFocusedValue={SALE_RANGE.start}
            firstDayOfWeek='mon'
          />
        </Variant>
      </Story>

      <Story
        title='Available dates'
        description='Dates outside minValue and maxValue are disabled. A range stops at the first unavailable date unless allowsNonContiguousRanges is set.'
      >
        <Variant label='minValue'>
          <RangeCalendar
            aria-label='Earliest print period'
            defaultValue={SALE_RANGE}
            minValue={WINDOW_START}
          />
        </Variant>
        <Variant label='minValue + maxValue'>
          <RangeCalendar
            aria-label='Promotion period'
            defaultValue={SALE_RANGE}
            minValue={WINDOW_START}
            maxValue={WINDOW_END}
          />
        </Variant>
        <Variant label='isDateUnavailable'>
          <RangeCalendar
            aria-label='Production period, weekdays only'
            defaultValue={WEEKDAY_RANGE}
            isDateUnavailable={isWeekendDay}
          />
        </Variant>
        <Variant label='allowsNonContiguousRanges'>
          <RangeCalendar
            aria-label='Shipping period, skipping weekends'
            defaultValue={SALE_RANGE}
            isDateUnavailable={isWeekendDay}
            allowsNonContiguousRanges
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled dims every date and blocks navigation; read-only keeps the range visible but fixed.'
      >
        <Variant label='Disabled'>
          <RangeCalendar aria-label='Archived sale period' defaultValue={SALE_RANGE} isDisabled />
        </Variant>
        <Variant label='Read-only'>
          <RangeCalendar aria-label='Published sale period' defaultValue={SALE_RANGE} isReadOnly />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='Click a start date, then an end date. Uncontrolled with defaultValue, or controlled with value and onChange.'
      >
        <Variant label='defaultValue'>
          <RangeCalendar aria-label='Sale period' defaultValue={SALE_RANGE} />
        </Variant>
        <Variant label='value + onChange' stack>
          <RangeCalendar
            aria-label='Campaign period'
            value={campaignRange}
            onChange={setCampaignRange}
          />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>
              {campaignRange.start.toString()} → {campaignRange.end.toString()}
            </Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
