'use client';

import { CalendarDate, isWeekend } from '@internationalized/date';
import { useState } from 'react';
import type { DateValue } from 'react-aria-components';
import Calendar from '@/components/system/Calendar/Calendar';
import { Readout, Story, Variant } from '../StoryKit';

const LAUNCH_DAY = new CalendarDate(2026, 12, 15);
const WINDOW_START = new CalendarDate(2026, 12, 7);
const WINDOW_END = new CalendarDate(2026, 12, 24);

const isWeekendDay = (date: DateValue) => isWeekend(date, 'en-US');

export default function CalendarStories() {
  const [publishDate, setPublishDate] = useState(LAUNCH_DAY);

  return (
    <>
      <Story
        title='Week start'
        description='firstDayOfWeek overrides the first day of the locale. Nothing is selected here: defaultFocusedValue picks the month that opens.'
      >
        <Variant label='sun'>
          <Calendar
            aria-label='Mockup delivery date, week starts on Sunday'
            defaultFocusedValue={LAUNCH_DAY}
            firstDayOfWeek='sun'
          />
        </Variant>
        <Variant label='mon'>
          <Calendar
            aria-label='Restock date, week starts on Monday'
            defaultFocusedValue={LAUNCH_DAY}
            firstDayOfWeek='mon'
          />
        </Variant>
      </Story>

      <Story
        title='Available dates'
        description='Dates outside minValue and maxValue, or matched by isDateUnavailable, cannot be selected.'
      >
        <Variant label='minValue + maxValue'>
          <Calendar
            aria-label='Promotion window date'
            defaultValue={LAUNCH_DAY}
            minValue={WINDOW_START}
            maxValue={WINDOW_END}
          />
        </Variant>
        <Variant label='isDateUnavailable'>
          <Calendar
            aria-label='Fulfillment date, weekdays only'
            defaultValue={LAUNCH_DAY}
            isDateUnavailable={isWeekendDay}
          />
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disabled dims every date and blocks navigation; read-only keeps the selection visible but fixed.'
      >
        <Variant label='Disabled'>
          <Calendar aria-label='Archived campaign date' defaultValue={LAUNCH_DAY} isDisabled />
        </Variant>
        <Variant label='Read-only'>
          <Calendar aria-label='Published campaign date' defaultValue={LAUNCH_DAY} isReadOnly />
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='Uncontrolled with defaultValue, or controlled with value and onChange.'
      >
        <Variant label='defaultValue'>
          <Calendar aria-label='Campaign launch date' defaultValue={LAUNCH_DAY} />
        </Variant>
        <Variant label='value + onChange' stack>
          <Calendar aria-label='Publish date' value={publishDate} onChange={setPublishDate} />
          <div className='flex flex-wrap gap-2'>
            <Readout label='value'>{publishDate.toString()}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
