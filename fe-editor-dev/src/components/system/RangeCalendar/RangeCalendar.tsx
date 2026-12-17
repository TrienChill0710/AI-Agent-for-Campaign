'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DateValue, RangeCalendarProps as RACRangeCalendarProps } from 'react-aria-components';
import {
  Button,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  RangeCalendar as RACRangeCalendar,
} from 'react-aria-components';
import iconBtnStyles from '@/styles/system/IconButton.module.css';
import styles from '@/styles/system/RangeCalendar.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface RangeCalendarProps<T extends DateValue>
  extends Omit<RACRangeCalendarProps<T>, 'className'> {
  className?: string;
}

// ── Component ──────────────────────────────────────────────────────────
export default function RangeCalendar<T extends DateValue>({
  className,
  ...props
}: RangeCalendarProps<T>) {
  const navBtnClass = [iconBtnStyles.root, iconBtnStyles.size32].join(' ');

  return (
    <RACRangeCalendar {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      <header className={styles.header}>
        <Button slot='previous' className={navBtnClass}>
          <span className={iconBtnStyles.icon} style={{ width: 16, height: 16 }}>
            <ChevronLeft size={16} />
          </span>
        </Button>
        <Heading className={styles.heading} />
        <Button slot='next' className={navBtnClass}>
          <span className={iconBtnStyles.icon} style={{ width: 16, height: 16 }}>
            <ChevronRight size={16} />
          </span>
        </Button>
      </header>
      <CalendarGrid className={styles.grid}>
        <CalendarGridHeader>
          {(day) => <CalendarHeaderCell className={styles.headerCell}>{day}</CalendarHeaderCell>}
        </CalendarGridHeader>
        <CalendarGridBody>
          {(date) => <CalendarCell date={date} className={styles.cell} />}
        </CalendarGridBody>
      </CalendarGrid>
    </RACRangeCalendar>
  );
}
