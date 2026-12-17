'use client';

import { type CalendarDate, parseDate } from '@internationalized/date';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Popover,
} from 'react-aria-components';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import calStyles from '@/styles/system/Calendar.module.css';
import styles from '@/styles/system/DatePicker.module.css';
import fieldStyles from './MoonphaseDateField.module.css';
import iconBtnStyles from '@/styles/system/IconButton.module.css';
import { MAX_YEAR, MIN_YEAR } from '../../data/engine/moonphase-date';

const MIN_DATE = parseDate(`${MIN_YEAR}-01-01`);
const MAX_DATE = parseDate(`${MAX_YEAR}-12-31`);
const NAV_BUTTON = [iconBtnStyles.root, iconBtnStyles.size32].join(' ');

interface DateProps {
  value: string;
  onChange: (date: string) => void;
}

export function MoonphaseDatePicker({
  value,
  onChange,
  label,
  openOnPress = false,
}: DateProps & { label: string; openOnPress?: boolean }): React.ReactElement {
  const [isOpen, setOpen] = useState(false);
  return (
    <div onPointerDown={stopCanvasPointerDown}>
      <I18nProvider locale='en-GB'>
        <DatePicker
          aria-label={label}
          value={parseDate(value)}
          minValue={MIN_DATE}
          maxValue={MAX_DATE}
          firstDayOfWeek='mon'
          shouldForceLeadingZeros
          isOpen={isOpen}
          onOpenChange={setOpen}
          onChange={(next: CalendarDate | null) => {
            if (next && next.compare(MIN_DATE) >= 0 && next.compare(MAX_DATE) <= 0) {
              onChange(next.toString());
            }
          }}
          className={`${styles.root} w-full!`}
        >
          <Group
            onClickCapture={
              openOnPress
                ? (event) => {
                    if (!(event.target as Element).closest('button')) setOpen(true);
                  }
                : undefined
            }
            className={`${styles.fieldWrap} ${fieldStyles.field} ${openOnPress ? 'cursor-pointer' : ''}`}
          >
            <Button
              aria-label='Open calendar'
              className='flex cursor-pointer text-(--content-neutral-medium) outline-none'
            >
              <CalendarDays size={16} aria-hidden='true' />
            </Button>
            <DateInput className={styles.dateInput}>
              {(segment) => (
                <DateSegment
                  segment={segment}
                  className={`${styles.segment} ${fieldStyles.segment}`}
                />
              )}
            </DateInput>
          </Group>
          <Popover className={styles.popover} placement='bottom start'>
            <Dialog className={styles.dialog}>
              <Calendar className={calStyles.root}>
                <header className={calStyles.header}>
                  <Button slot='previous' className={NAV_BUTTON}>
                    <ChevronLeft size={16} />
                  </Button>
                  <Heading className={calStyles.heading} />
                  <Button slot='next' className={NAV_BUTTON}>
                    <ChevronRight size={16} />
                  </Button>
                </header>
                <CalendarGrid className={calStyles.grid}>
                  <CalendarGridHeader>
                    {(day) => (
                      <CalendarHeaderCell className={calStyles.headerCell}>
                        {day}
                      </CalendarHeaderCell>
                    )}
                  </CalendarGridHeader>
                  <CalendarGridBody>
                    {(date) => <CalendarCell date={date} className={calStyles.cell} />}
                  </CalendarGridBody>
                </CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
      </I18nProvider>
    </div>
  );
}

export default function MoonphaseDateField(props: DateProps): React.ReactElement {
  return (
    <PanelSection title='Date Input'>
      <MoonphaseDatePicker {...props} label='Date Input' />
    </PanelSection>
  );
}
