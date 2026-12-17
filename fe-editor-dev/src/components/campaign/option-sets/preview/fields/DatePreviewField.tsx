'use client';

import { type CalendarDate, parseDate } from '@internationalized/date';
import classNames from 'classnames';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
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
import calStyles from '@/styles/system/Calendar.module.css';
import pickerStyles from '@/styles/system/DatePicker.module.css';
import iconBtnStyles from '@/styles/system/IconButton.module.css';
import styles from '../../../Campaign.module.css';
import { previewFieldBorderClass, previewFieldClass } from '../previewStyles';
import type { PreviewFieldProps } from '../types';

const MIN_DATE = parseDate('1000-01-01');
const MAX_DATE = parseDate('9999-12-31');
const NAV_BUTTON = [iconBtnStyles.root, iconBtnStyles.size32].join(' ');

const toDate = (text: string): CalendarDate | null => {
  try {
    return text ? parseDate(text) : null;
  } catch {
    return null;
  }
};

export default function DatePreviewField({ option, value, isActive, onChange }: PreviewFieldProps) {
  return (
    <I18nProvider locale='en-GB'>
      <DatePicker
        aria-label={option.label}
        value={toDate(value.text)}
        minValue={MIN_DATE}
        maxValue={MAX_DATE}
        firstDayOfWeek='mon'
        shouldForceLeadingZeros
        onChange={(next: CalendarDate | null) => {
          if (!next) onChange({ text: '' });
          else if (next.compare(MIN_DATE) >= 0 && next.compare(MAX_DATE) <= 0) {
            onChange({ text: next.toString() });
          }
        }}
        className='w-full'
      >
        <Group
          className={classNames(
            styles.previewField,
            previewFieldClass,
            previewFieldBorderClass(isActive),
            'items-center p-3',
          )}
        >
          <DateInput className='flex min-w-0 flex-1 t12-regular text-(--content-neutral-strong)'>
            {(segment) => (
              <DateSegment
                segment={segment}
                className='outline-none data-placeholder:text-(--content-neutral-medium) data-[type=literal]:text-(--content-neutral-medium)'
              />
            )}
          </DateInput>
          <Button
            aria-label='Open calendar'
            className='flex cursor-pointer text-(--content-neutral-medium) outline-none'
          >
            <CalendarDays size={16} aria-hidden='true' />
          </Button>
        </Group>
        <Popover className={pickerStyles.popover} placement='bottom start'>
          <Dialog className={pickerStyles.dialog}>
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
                    <CalendarHeaderCell className={calStyles.headerCell}>{day}</CalendarHeaderCell>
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
  );
}
