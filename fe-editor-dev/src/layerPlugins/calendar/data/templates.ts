import {
  CalCheckmarkShape,
  CalComponent,
  CalDayStyle,
  CalGridHeader,
  CalGridSpan,
  CalMonthStyle,
  type CalStyle,
  CalTextCase,
  CalWeekStart,
  CalYearStyle,
} from './engine/calendar.enum';
import type { CalTextAlign } from './schema';

export type TemplateRect = readonly [number, number, number, number];

export interface TemplateText {
  font: string;
  weight?: number;
  size?: number;
  color: string;
  spacing?: number;
  textCase?: CalTextCase;
  italic?: boolean;
  align?: CalTextAlign;
}

interface TemplateCheckmark {
  shape: CalCheckmarkShape;
  color: string;
  size: number;
  aspect?: number;
  outline?: number;
  rotation?: number;
  spanHeader?: boolean;
}

export type TemplatePart =
  | {
      part: 'text';
      component: CalComponent.WEEKDAY | CalComponent.DAY | CalComponent.MONTH | CalComponent.YEAR;
      style: CalStyle;
      format?: string;
      box: TemplateRect;
      rotation?: number;
      text: TemplateText;
    }
  | {
      part: 'grid';
      box: TemplateRect;
      weekStart: CalWeekStart;
      header?: CalGridHeader;
      span?: CalGridSpan;
      headerRatio?: number;
      dateText: TemplateText;
      weekText?: TemplateText;
      checkmark: TemplateCheckmark | null;
      lines?: { color: string; width: number };
    }
  | { part: 'line'; box: TemplateRect; color: string; dash?: readonly [number, number] }
  | { part: 'label'; content: string; box: TemplateRect; text: TemplateText };

export interface CalendarTemplate {
  id: string;
  name: string;
  date: string;
  size: number;
  parts: readonly TemplatePart[];
}

const INK = '#27272A';
const MUTED = '#71717A';
const RED = '#E5484D';
const HEART_ASPECT = 1.09;
const DOTS = [0.03, 2.29] as const;
const DASHES = [4, 3.5] as const;
const FULL: readonly [number, number] = [4, 84];

const centred = (y: number, height: number): TemplateRect => [FULL[0], y, FULL[1], height];

export const DEFAULT_CALENDAR_TEMPLATE: CalendarTemplate = {
  id: 'calendar',
  name: 'Calendar',
  date: '2026-09-08',
  size: 236,
  parts: [
    {
      part: 'text',
      component: CalComponent.MONTH,
      style: CalMonthStyle.FULL,
      format: '{month:full} {year:full}',
      box: [0, 4, 236, 36],
      text: { font: 'Fraunces', weight: 600, color: '#52525B' },
    },
    {
      part: 'grid',
      box: [0, 48, 236, 188],
      weekStart: CalWeekStart.SUNDAY,
      dateText: { font: 'Fraunces', weight: 600, size: 12, color: '#52525B' },
      checkmark: { shape: CalCheckmarkShape.CIRCLE, color: '#18181B', size: 30 },
    },
  ],
};

export const CALENDAR_TEMPLATES: readonly CalendarTemplate[] = [
  {
    id: 'ticket-typewriter',
    name: 'Ticket typewriter',
    date: '2026-02-14',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.PADDED,
        format: '{month:padded} / {year:full}',
        box: centred(2, 7),
        text: { font: 'Caveat', color: INK },
      },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        format: '{month:full}.',
        box: centred(10.2, 13),
        text: { font: 'Special Elite', color: INK, textCase: CalTextCase.UPPER },
      },
      { part: 'line', box: [4, 26.56, 84, 0.875], color: INK, dash: DOTS },
      {
        part: 'grid',
        box: [4.1, 29.33, 84, 42.84],
        weekStart: CalWeekStart.MONDAY,
        header: CalGridHeader.TWO,
        headerRatio: 1.35,
        weekText: {
          font: 'Courier Prime',
          weight: 700,
          size: 4.75,
          color: INK,
          textCase: CalTextCase.UPPER,
        },
        dateText: { font: 'Courier Prime', size: 4, color: INK },
        checkmark: { shape: CalCheckmarkShape.HEART, color: RED, size: 94, aspect: HEART_ASPECT },
      },
      { part: 'line', box: [4, 76.06, 84, 0.875], color: INK, dash: DOTS },
      {
        part: 'label',
        content: 'New month, new beginning!',
        box: centred(79.6, 9),
        text: { font: 'Caveat', size: 7, color: INK },
      },
    ],
  },
  {
    id: 'big-month-number',
    name: 'Big month number',
    date: '2026-09-18',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.PADDED,
        box: [4, -2, 36, 35],
        text: { font: 'Abril Fatface', color: INK, align: 'start' },
      },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: [44, 7, 44, 9],
        text: {
          font: 'Bebas Neue',
          color: INK,
          spacing: 12,
          textCase: CalTextCase.UPPER,
          align: 'end',
        },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: [60, 17, 28, 9],
        text: { font: 'Bebas Neue', color: MUTED, spacing: 12, align: 'end' },
      },
      { part: 'line', box: [4, 31.31, 84, 0.375], color: INK },
      {
        part: 'grid',
        box: [4.11, 31.95, 83.86, 54.6],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.42,
        weekText: { font: 'Bebas Neue', size: 5, color: INK },
        dateText: { font: 'Playfair Display', size: 4.25, color: INK },
        checkmark: { shape: CalCheckmarkShape.CIRCLE, color: INK, size: 69 },
      },
    ],
  },
  {
    id: 'script-holiday',
    name: 'Script holiday',
    date: '2026-12-25',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(2.6, 24),
        text: { font: 'Great Vibes', color: INK },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: centred(25.2, 5),
        text: { font: 'Cormorant Garamond', color: INK, spacing: 60 },
      },
      {
        part: 'grid',
        box: [6.29, 32.42, 79.94, 49.16],
        weekStart: CalWeekStart.SUNDAY,
        headerRatio: 1.34,
        weekText: { font: 'Cormorant Garamond', weight: 700, size: 4.75, color: INK },
        dateText: { font: 'Cormorant Garamond', size: 5.25, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.CIRCLE,
          color: RED,
          size: 81,
          aspect: 1.095,
          outline: 0.056,
        },
      },
    ],
  },
  {
    id: 'bold-poster',
    name: 'Bold poster',
    date: '2026-06-20',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(-6.6, 45),
        text: { font: 'Anton', color: INK, textCase: CalTextCase.UPPER },
      },
      { part: 'line', box: [4, 32.5, 84, 1], color: INK },
      {
        part: 'grid',
        box: [4.2, 33.7, 84, 51.1],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.39,
        weekText: { font: 'Space Mono', weight: 700, size: 3.75, color: INK },
        dateText: { font: 'Space Mono', size: 3.75, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.ROUNDED_SQUARE,
          color: INK,
          size: 99,
          aspect: 1.344,
        },
      },
    ],
  },
  {
    id: 'side-month',
    name: 'Side month',
    date: '2026-11-11',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: [-17.5, 37.4, 56, 17],
        rotation: -90,
        text: { font: 'Bebas Neue', color: INK, spacing: 8, textCase: CalTextCase.UPPER },
      },
      { part: 'line', box: [20.31, 8.5, 0.375, 75], color: INK },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: [52, 7, 36.8, 11],
        text: { font: 'Instrument Serif', color: INK, align: 'end' },
      },
      {
        part: 'grid',
        box: [24.28, 19.84, 66.15, 66.56],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.4,
        weekText: { font: 'Instrument Serif', size: 5.25, color: INK, italic: true },
        dateText: { font: 'Instrument Serif', size: 5.25, color: INK },
        checkmark: { shape: CalCheckmarkShape.CIRCLE, color: INK, size: 69 },
      },
    ],
  },
  {
    id: 'planner-table',
    name: 'Planner table',
    date: '2026-10-31',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: [4, 1.8, 52, 18],
        text: { font: 'Instrument Serif', color: INK, align: 'start', italic: true },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: [60, 8, 28.2, 9],
        text: { font: 'Instrument Serif', color: INK, align: 'end' },
      },
      {
        part: 'grid',
        box: [4, 20.74, 84, 61.77],
        weekStart: CalWeekStart.MONDAY,
        header: CalGridHeader.SHORT,
        headerRatio: 0.615,
        weekText: { font: 'Instrument Serif', size: 4.5, color: INK },
        dateText: { font: 'Instrument Serif', size: 5, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.HEART,
          color: '#F9C6CC',
          size: 100,
          aspect: HEART_ASPECT,
        },
        lines: { color: '#A1A1AA', width: 0.25 },
      },
    ],
  },
  {
    id: 'editorial-year',
    name: 'Editorial year',
    date: '2026-03-08',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: centred(-1.4, 29),
        text: { font: 'Playfair Display', color: INK },
      },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(21.1, 13),
        text: {
          font: 'Playfair Display',
          color: MUTED,
          textCase: CalTextCase.LOWER,
          italic: true,
        },
      },
      { part: 'line', box: [26, 34.875, 40, 0.25], color: INK },
      {
        part: 'grid',
        box: [6.08, 36.41, 80.15, 56.86],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.35,
        weekText: { font: 'Playfair Display', size: 4.25, color: INK, italic: true },
        dateText: { font: 'Playfair Display', size: 4, color: INK },
        checkmark: { shape: CalCheckmarkShape.CIRCLE, color: INK, size: 69 },
      },
    ],
  },
  {
    id: 'retro-summer',
    name: 'Retro summer',
    date: '2026-07-17',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(-0.9, 31),
        text: { font: 'Pacifico', color: '#E76F51' },
      },
      {
        part: 'grid',
        box: [3.99, 26.98, 84.1, 55.8],
        weekStart: CalWeekStart.SUNDAY,
        header: CalGridHeader.TWO,
        headerRatio: 1.38,
        weekText: { font: 'Fraunces', weight: 600, size: 4, color: '#E76F51' },
        dateText: { font: 'Fraunces', size: 4.25, color: INK },
        checkmark: { shape: CalCheckmarkShape.PILL, color: '#F4A261', size: 100, aspect: 1.357 },
      },
    ],
  },
  {
    id: 'special-day',
    name: 'Special day',
    date: '2026-02-14',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.DAY,
        style: CalDayStyle.NUMBER,
        box: centred(-0.4, 65),
        text: { font: 'Bodoni Moda', color: INK },
      },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(2.9, 9),
        text: { font: 'Bodoni Moda', color: INK, spacing: 40, textCase: CalTextCase.UPPER },
      },
      { part: 'line', box: [12, 57.875, 68, 0.25], color: INK },
      {
        part: 'grid',
        box: [12.13, 60.38, 68.1, 16.96],
        weekStart: CalWeekStart.MONDAY,
        span: CalGridSpan.CENTERED,
        weekText: { font: 'Bodoni Moda', size: 3.75, color: MUTED },
        dateText: { font: 'Bodoni Moda', size: 4.5, color: INK },
        checkmark: { shape: CalCheckmarkShape.HEART, color: RED, size: 85, aspect: HEART_ASPECT },
      },
      { part: 'line', box: [12, 81.375, 68, 0.25], color: INK },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: centred(83.1, 7),
        text: { font: 'Bodoni Moda', color: INK, spacing: 60 },
      },
    ],
  },
  {
    id: 'week-strip',
    name: 'Week strip',
    date: '2026-05-16',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(16.4, 36),
        text: { font: 'Anton', color: INK, textCase: CalTextCase.UPPER },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: centred(12.9, 8),
        text: { font: 'Space Mono', color: INK, spacing: 50 },
      },
      { part: 'line', box: [4, 51.75, 84, 0.5], color: INK },
      {
        part: 'grid',
        box: [4.1, 56.33, 84, 15.7],
        weekStart: CalWeekStart.MONDAY,
        header: CalGridHeader.SHORT,
        span: CalGridSpan.WEEK,
        weekText: { font: 'Space Mono', size: 3, color: MUTED, textCase: CalTextCase.UPPER },
        dateText: { font: 'Space Mono', weight: 700, size: 5.25, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.PILL,
          color: INK,
          size: 100,
          aspect: 0.6,
          spanHeader: true,
        },
      },
      { part: 'line', box: [4, 76.75, 84, 0.5], color: INK },
    ],
  },
  {
    id: 'handwritten-circle',
    name: 'Handwritten circle',
    date: '2026-08-22',
    size: 92,
    parts: [
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: [6, 2.4, 60, 23],
        text: { font: 'DM Serif Display', color: INK, align: 'start', italic: true },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        box: [60, 13.2, 28.5, 8],
        text: { font: 'DM Serif Display', color: MUTED, align: 'end', italic: true },
      },
      { part: 'line', box: [6, 26.375, 80, 0.25], color: INK },
      {
        part: 'grid',
        box: [6.29, 28.05, 79.92, 62.4],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.34,
        weekText: { font: 'Fraunces', weight: 600, size: 3.75, color: INK },
        dateText: { font: 'Fraunces', size: 4, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.CIRCLE,
          color: RED,
          size: 100,
          aspect: 1.298,
          outline: 0.04,
          rotation: -12,
        },
      },
    ],
  },
  {
    id: 'our-date',
    name: 'Our date',
    date: '2026-04-24',
    size: 92,
    parts: [
      {
        part: 'label',
        content: 'Our special day',
        box: centred(3.6, 14),
        text: { font: 'Dancing Script', size: 11.5, color: INK },
      },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        format: '{month:full} {year:full}',
        box: centred(20.6, 5),
        text: {
          font: 'Cormorant Garamond',
          color: INK,
          spacing: 35,
          textCase: CalTextCase.UPPER,
        },
      },
      {
        part: 'grid',
        box: [5.97, 26.9, 80.27, 51.7],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.46,
        weekText: { font: 'Cormorant Garamond', weight: 700, size: 4.5, color: INK },
        dateText: { font: 'Cormorant Garamond', size: 5, color: INK },
        checkmark: { shape: CalCheckmarkShape.HEART, color: RED, size: 94, aspect: HEART_ASPECT },
      },
      {
        part: 'label',
        content: 'forever starts here',
        box: centred(82.1, 8),
        text: { font: 'Dancing Script', size: 6.5, color: MUTED },
      },
    ],
  },
  {
    id: 'mono-receipt',
    name: 'Mono receipt',
    date: '2026-11-26',
    size: 92,
    parts: [
      { part: 'line', box: [4, 3.25, 84, 0.5], color: INK, dash: DASHES },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.PADDED,
        format: '{month:padded}.{year:full}',
        box: centred(4, 17),
        text: { font: 'Space Mono', weight: 700, color: INK },
      },
      { part: 'line', box: [4, 21.75, 84, 0.5], color: INK, dash: DASHES },
      {
        part: 'grid',
        box: [4.4, 23.24, 84, 58.76],
        weekStart: CalWeekStart.MONDAY,
        header: CalGridHeader.TWO,
        headerRatio: 1.35,
        weekText: {
          font: 'Courier Prime',
          weight: 700,
          size: 4.25,
          color: INK,
          textCase: CalTextCase.UPPER,
        },
        dateText: { font: 'Courier Prime', size: 4.75, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.ROUNDED_SQUARE,
          color: INK,
          size: 99,
          aspect: 1.344,
        },
      },
      { part: 'line', box: [4, 83.75, 84, 0.5], color: INK, dash: DASHES },
      {
        part: 'label',
        content: '* * * save the date * * *',
        box: centred(85.9, 5),
        text: { font: 'Space Mono', size: 3.5, color: INK },
      },
    ],
  },
  {
    id: 'classic-serif',
    name: 'Classic serif',
    date: '2026-01-01',
    size: 92,
    parts: [
      { part: 'line', box: [6, 4.25, 80, 0.5], color: INK },
      { part: 'line', box: [6, 6.4, 80, 0.2], color: INK },
      {
        part: 'text',
        component: CalComponent.MONTH,
        style: CalMonthStyle.FULL,
        box: centred(9.2, 15),
        text: {
          font: 'Cormorant Garamond',
          color: INK,
          spacing: 25,
          textCase: CalTextCase.UPPER,
        },
      },
      {
        part: 'text',
        component: CalComponent.YEAR,
        style: CalYearStyle.FULL,
        format: '{year:words}',
        box: centred(23.4, 6),
        text: { font: 'Instrument Serif', color: MUTED, italic: true },
      },
      { part: 'line', box: [6, 32.9, 80, 0.2], color: INK },
      {
        part: 'grid',
        box: [6.06, 34.01, 80.38, 48.24],
        weekStart: CalWeekStart.MONDAY,
        headerRatio: 1.43,
        weekText: { font: 'Cormorant Garamond', weight: 700, size: 4.25, color: INK },
        dateText: { font: 'Cormorant Garamond', size: 5, color: INK },
        checkmark: {
          shape: CalCheckmarkShape.CIRCLE,
          color: RED,
          size: 81,
          aspect: 1.094,
          outline: 0.058,
        },
      },
      { part: 'line', box: [6, 87.75, 80, 0.5], color: INK },
    ],
  },
];

export const findCalendarTemplate = (id: string | undefined): CalendarTemplate | undefined =>
  id === DEFAULT_CALENDAR_TEMPLATE.id
    ? DEFAULT_CALENDAR_TEMPLATE
    : CALENDAR_TEMPLATES.find((template) => template.id === id);
