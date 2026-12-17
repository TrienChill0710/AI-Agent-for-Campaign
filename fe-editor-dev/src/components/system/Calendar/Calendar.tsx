'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DateValue, CalendarProps as RACCalendarProps } from 'react-aria-components';
import {
  Button,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  Calendar as RACCalendar,
} from 'react-aria-components';
import styles from '@/styles/system/Calendar.module.css';
import iconBtnStyles from '@/styles/system/IconButton.module.css';

// ── Calendar ───────────────────────────────────────────────────────────
export interface CalendarProps<T extends DateValue> extends Omit<RACCalendarProps<T>, 'className'> {
  className?: string;
}

export default function Calendar<T extends DateValue>({ className, ...props }: CalendarProps<T>) {
  const navBtnClass = [iconBtnStyles.root, iconBtnStyles.size32].join(' ');

  return (
    <RACCalendar {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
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
    </RACCalendar>
  );
}
