'use client';

import { CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import type { DateValue, DatePickerProps as RACDatePickerProps } from 'react-aria-components';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateInput,
  DateSegment,
  Dialog,
  FieldError,
  Group,
  Heading,
  Label,
  Popover,
  DatePicker as RACDatePicker,
  Text,
} from 'react-aria-components';
import IconButton from '@/components/system/IconButton/IconButton';
import calStyles from '@/styles/system/Calendar.module.css';
import styles from '@/styles/system/DatePicker.module.css';
import iconBtnStyles from '@/styles/system/IconButton.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export interface DatePickerProps<T extends DateValue>
  extends Omit<RACDatePickerProps<T>, 'className'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  className?: string;
  /** Hien nut xoa khi da chon ngay, de bo loc ve "tat ca". */
  isClearable?: boolean;
}

// ── Component ──────────────────────────────────────────────────────────
export default function DatePicker<T extends DateValue>({
  label,
  description,
  errorMessage,
  className,
  isClearable = false,
  ...props
}: DatePickerProps<T>) {
  const [isHovered, setIsHovered] = useState(false);
  // Da chon ngay + dang hover thi icon lich doi thanh nut xoa, thay vi them
  // mot nut rieng lam chat cho o input.
  const showClear = isClearable && props.value != null && isHovered;
  const navBtnClass = [iconBtnStyles.root, iconBtnStyles.size32].join(' ');

  return (
    <RACDatePicker {...props} className={[styles.root, className].filter(Boolean).join(' ')}>
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <Group
        className={styles.fieldWrap}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
      >
        <DateInput className={styles.dateInput}>
          {(segment) => <DateSegment segment={segment} className={styles.segment} />}
        </DateInput>
        {showClear ? (
          // Dung <button> thuong: moi RAC <Button> ben trong DatePicker deu mo
          // popover, dung IconButton o day se vua xoa vua bung lich.
          <button
            type='button'
            className={[iconBtnStyles.root, iconBtnStyles.size24].join(' ')}
            aria-label='Clear date'
            onClick={() => props.onChange?.(null)}
          >
            <X size={16} />
          </button>
        ) : (
          <IconButton icon={<CalendarIcon />} size='24' aria-label='Open calendar' />
        )}
      </Group>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
      <Popover className={styles.popover} placement='bottom start'>
        <Dialog className={styles.dialog}>
          <Calendar className={calStyles.root}>
            <header className={calStyles.header}>
              <Button slot='previous' className={navBtnClass}>
                <span className={iconBtnStyles.icon} style={{ width: 16, height: 16 }}>
                  <ChevronLeft size={16} />
                </span>
              </Button>
              <Heading className={calStyles.heading} />
              <Button slot='next' className={navBtnClass}>
                <span className={iconBtnStyles.icon} style={{ width: 16, height: 16 }}>
                  <ChevronRight size={16} />
                </span>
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
    </RACDatePicker>
  );
}
