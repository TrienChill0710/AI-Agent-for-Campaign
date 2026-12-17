'use client';

import type React from 'react';
import { type RefObject, useContext, useEffect, useId, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { type CalendarDate, parseDate } from '@internationalized/date';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarStateContext,
} from 'react-aria-components';
import type { StarMapLocation } from '@makeit-pod/core/artwork/layers/starmap/engine/types';
import {
  type StarMapLocationSuggestion,
  searchStarMapLocations,
} from '@/lib/artwork/starMap/searchLocations';
import styles from './StarMapBuyerFields.module.css';

const FIELD_CLASS =
  't12-regular flex h-9 w-full items-center rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-2.75 text-left text-(--content-neutral-medium) outline-none';
const MONTHS = Array.from({ length: 12 }, (_, month) => dayjs().month(month).format('MMMM'));
const FIRST_YEAR = 1900;
const LAST_YEAR = new Date().getFullYear() + 10;
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const SEARCH_DEBOUNCE_MS = 300;

function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [ref, open, close]);
}

function FieldLabel({ id, children }: { id: string; children: string }): React.ReactElement {
  return (
    <span id={id} className='t12-medium text-(--content-neutral-medium)'>
      {children}
    </span>
  );
}

function MonthDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: { value: number; label: string }[];
  onChange: (value: number) => void;
}): React.ReactElement {
  return (
    <span className={styles.monthDropdown}>
      {options.find((option) => option.value === value)?.label}
      <ChevronDown size={12} />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}

function MonthSelector(): React.ReactElement | null {
  const state = useContext(CalendarStateContext);
  if (!state) return null;
  const { focusedDate } = state;
  return (
    <div className={styles.monthSelector}>
      <div className={styles.monthDropdowns}>
        <MonthDropdown
          label='Month'
          value={focusedDate.month}
          options={MONTHS.map((label, index) => ({ value: index + 1, label }))}
          onChange={(month) => state.setFocusedDate(focusedDate.set({ month }))}
        />
        <MonthDropdown
          label='Year'
          value={focusedDate.year}
          options={YEARS.map((year) => ({ value: year, label: String(year) }))}
          onChange={(year) => state.setFocusedDate(focusedDate.set({ year }))}
        />
      </div>
      <div className={styles.arrows}>
        <Button slot='previous' aria-label='Previous month' className={styles.arrow}>
          <ChevronLeft size={12} />
        </Button>
        <Button slot='next' aria-label='Next month' className={styles.arrow}>
          <ChevronRight size={12} />
        </Button>
      </div>
    </div>
  );
}

export function StarMapDateField({
  value,
  onChange,
  displayFormat = 'MM/DD/YYYY',
  placeholder,
  focusDate,
}: {
  value: string | null;
  onChange: (date: string) => void;
  displayFormat?: string;
  placeholder?: string;
  focusDate?: string;
}): React.ReactElement {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const close = () => setOpen(false);
  useDismiss(rootRef, open, close);
  const date = value ? parseDate(value) : null;

  return (
    <div className='flex flex-col gap-2'>
      <FieldLabel id={labelId}>Date</FieldLabel>
      <div ref={rootRef} className='relative'>
        <button
          type='button'
          aria-labelledby={labelId}
          aria-haspopup='dialog'
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className={`${FIELD_CLASS} cursor-pointer`}
        >
          {value ? dayjs(value).format(displayFormat) : placeholder}
        </button>
        {open ? (
          <div
            role='dialog'
            aria-labelledby={labelId}
            className={`${styles.popover} ${styles.calendar}`}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Escape') close();
            }}
          >
            <Calendar
              aria-label='Date'
              value={date}
              defaultFocusedValue={date ?? (focusDate ? parseDate(focusDate) : undefined)}
              firstDayOfWeek='mon'
              minValue={parseDate(`${FIRST_YEAR}-01-01`)}
              maxValue={parseDate(`${LAST_YEAR}-12-31`)}
              autoFocus
              onChange={(next: CalendarDate) => {
                onChange(next.toString());
                close();
              }}
              className='contents'
            >
              <MonthSelector />
              <CalendarGrid className={styles.grid} weekdayStyle='short'>
                <CalendarGridHeader>
                  {(day) => (
                    <CalendarHeaderCell className={styles.weekday}>
                      {day.slice(0, 2)}
                    </CalendarHeaderCell>
                  )}
                </CalendarGridHeader>
                <CalendarGridBody>
                  {(day) => <CalendarCell date={day} className={styles.day} />}
                </CalendarGridBody>
              </CalendarGrid>
            </Calendar>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function StarMapLocationField({
  value,
  onChange,
}: {
  value: StarMapLocation;
  onChange: (location: StarMapLocation) => void;
}): React.ReactElement {
  const [query, setQuery] = useState<string | null>(null);
  const [results, setResults] = useState<StarMapLocationSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const listId = useId();
  const open = query !== null && query.trim() !== '';
  const close = () => setQuery(null);
  useDismiss(rootRef, open, close);

  useEffect(() => {
    const q = query?.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchStarMapLocations(q, controller.signal)
        .catch(() => [])
        .then((found) => {
          if (controller.signal.aborted) return;
          setResults(found);
          setActive(0);
          setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const choose = (location: StarMapLocationSuggestion) => {
    onChange({ id: location.id, name: location.name, lat: location.lat, lng: location.lng });
    close();
    inputRef.current?.blur();
  };

  return (
    <div className='flex flex-col gap-2'>
      <FieldLabel id={labelId}>Location</FieldLabel>
      <div ref={rootRef} className='relative'>
        <input
          ref={inputRef}
          role='combobox'
          aria-labelledby={labelId}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete='list'
          aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
          value={query ?? value.name}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={close}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Escape') {
              close();
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              if (results.length) setActive((active + step + results.length) % results.length);
            } else if (event.key === 'Enter' && open && results[active]) {
              choose(results[active]);
            }
          }}
          className={FIELD_CLASS}
        />
        {open && (results.length > 0 || !searching) ? (
          <div className={`${styles.popover} ${styles.menu}`}>
            <div id={listId} role='listbox' aria-labelledby={labelId} className='contents'>
              {results.map((location, index) => (
                <div
                  key={location.id}
                  id={`${listId}-${index}`}
                  role='option'
                  tabIndex={-1}
                  aria-selected={index === active}
                  data-active={index === active ? '' : undefined}
                  onPointerEnter={() => setActive(index)}
                  onPointerDown={(event) => event.stopPropagation()}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(location)}
                  className={styles.option}
                >
                  <span className={styles.optionTitle}>{location.name}</span>
                  {location.description ? (
                    <span className={styles.optionDescription}>{location.description}</span>
                  ) : null}
                </div>
              ))}
            </div>
            {results.length ? null : <div className={styles.empty}>No locations found</div>}
          </div>
        ) : null}
      </div>
    </div>
  );
}
