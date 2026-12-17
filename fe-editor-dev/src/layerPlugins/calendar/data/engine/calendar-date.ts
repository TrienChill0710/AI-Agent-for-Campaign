import {
  CalComponent,
  CalGridHeader,
  CalGridSpan,
  CalDayStyle,
  CalMonthStyle,
  type CalStyle,
  CalWeekStart,
  type CalWeekday,
  CalWeekdayStyle,
  CalYearStyle,
} from './calendar.enum';

export interface CalDate {
  year: number;
  month: number;
  day: number;
}

export const MIN_YEAR = 1000;
export const MAX_YEAR = 9999;

export const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const daysInMonth = (year: number, month: number) =>
  month === 2 && isLeapYear(year) ? 29 : MONTH_DAYS[month - 1];

const SAKAMOTO = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];

export function weekdayOf({ year, month, day }: CalDate): CalWeekday {
  const y = month < 3 ? year - 1 : year;
  return ((y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) +
    SAKAMOTO[month - 1] +
    day) %
    7) as CalWeekday;
}

function isValidDate(date: CalDate): boolean {
  const { year, month, day } = date;
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= MIN_YEAR &&
    year <= MAX_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDate(value: unknown): CalDate | null {
  if (typeof value !== 'string') return null;
  const match = ISO.exec(value);
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidDate(date) ? date : null;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export const toIsoDate = ({ year, month, day }: CalDate) =>
  `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

const DMY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

export function parseDmyDate(value: string): CalDate | null {
  const match = DMY.exec(value.trim());
  if (!match) return null;
  const date = { year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) };
  return isValidDate(date) ? date : null;
}

export const toDmyDate = ({ year, month, day }: CalDate) =>
  `${pad(day)}/${pad(month)}/${pad(year, 4)}`;

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const suffix = ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix}`;
}

const ROMAN: readonly [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

export function roman(n: number): string {
  let rest = n;
  let out = '';
  for (const [value, numeral] of ROMAN) {
    while (rest >= value) {
      out += numeral;
      rest -= value;
    }
  }
  return out;
}

function formatWeekday(weekday: CalWeekday, style: CalWeekdayStyle): string {
  const name = WEEKDAY_NAMES[weekday];
  if (style === CalWeekdayStyle.SHORT) return name.slice(0, 3);
  if (style === CalWeekdayStyle.INITIAL) return name[0];
  return name;
}

export function formatGridHeader(weekday: CalWeekday, header: CalGridHeader): string {
  const name = WEEKDAY_NAMES[weekday];
  if (header === CalGridHeader.TWO) return name.slice(0, 2);
  if (header === CalGridHeader.SHORT) return name.slice(0, 3);
  return name[0];
}

const ONES = [
  '',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function underHundred(n: number): string {
  if (n < 20) return ONES[n];
  const ones = n % 10;
  return ones ? `${TENS[Math.floor(n / 10)]}-${ONES[ones]}` : TENS[n / 10];
}

function underThousand(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = hundreds ? `${ONES[hundreds]} hundred` : '';
  return [head, rest ? underHundred(rest) : ''].filter(Boolean).join(' ');
}

function yearInWords(year: number): string {
  const thousands = Math.floor(year / 1000);
  const rest = year % 1000;
  return [thousands ? `${ONES[thousands]} thousand` : '', rest ? underThousand(rest) : '']
    .filter(Boolean)
    .join(' ');
}

export function formatCalendarText(
  component: CalComponent,
  style: CalStyle,
  date: CalDate,
): string {
  switch (component) {
    case CalComponent.WEEKDAY:
      return formatWeekday(weekdayOf(date), style as CalWeekdayStyle);
    case CalComponent.DAY:
      if (style === CalDayStyle.PADDED) return pad(date.day);
      if (style === CalDayStyle.ORDINAL) return ordinal(date.day);
      return String(date.day);
    case CalComponent.MONTH: {
      const name = MONTH_NAMES[date.month - 1];
      if (style === CalMonthStyle.SHORT) return name.slice(0, 3);
      if (style === CalMonthStyle.NUMBER) return String(date.month);
      if (style === CalMonthStyle.PADDED) return pad(date.month);
      if (style === CalMonthStyle.ROMAN) return roman(date.month);
      return name;
    }
    case CalComponent.YEAR:
      return style === CalYearStyle.SHORT ? pad(date.year % 100) : String(date.year);
    default:
      return '';
  }
}

const TOKEN = /\{(weekday|day|month|year):([a-z]+)\}/g;
const TOKEN_COMPONENT: Record<string, CalComponent> = {
  weekday: CalComponent.WEEKDAY,
  day: CalComponent.DAY,
  month: CalComponent.MONTH,
  year: CalComponent.YEAR,
};

export function formatCalendarPattern(pattern: string, date: CalDate): string {
  return pattern.replace(TOKEN, (token, part: string, style: string) => {
    if (part === 'year' && style === 'words') return yearInWords(date.year);
    const component = TOKEN_COMPONENT[part];
    if (!(CAL_STYLE_SET[component]?.has(style) ?? false)) return token;
    return formatCalendarText(component, style as CalStyle, date);
  });
}

const CAL_STYLE_SET: Partial<Record<CalComponent, Set<string>>> = {
  [CalComponent.WEEKDAY]: new Set<string>(Object.values(CalWeekdayStyle)),
  [CalComponent.DAY]: new Set<string>(Object.values(CalDayStyle)),
  [CalComponent.MONTH]: new Set<string>(Object.values(CalMonthStyle)),
  [CalComponent.YEAR]: new Set<string>(Object.values(CalYearStyle)),
};

function dayNumber({ year, month, day }: CalDate): number {
  const y = month <= 2 ? year - 1 : year;
  const m = month <= 2 ? month + 12 : month;
  return (
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) +
    Math.floor((153 * (m - 3) + 2) / 5) +
    day
  );
}

function addDays(date: CalDate, days: number): CalDate {
  let { year, month, day } = date;
  day += days;
  while (day < 1) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    day += daysInMonth(year, month);
  }
  while (day > daysInMonth(year, month)) {
    day -= daysInMonth(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return { year, month, day };
}

const isSameDate = (a: CalDate, b: CalDate) => dayNumber(a) === dayNumber(b);

interface CalGridCell {
  day: number;
  isTarget: boolean;
}

export function gridLayout(
  date: CalDate,
  weekStart: CalWeekStart,
  span: CalGridSpan,
): { columns: CalWeekday[]; rows: (CalGridCell | null)[][] } {
  if (span === CalGridSpan.MONTH) {
    return {
      columns: weekColumns(weekStart),
      rows: monthWeeks(date, weekStart).map((week) =>
        week.map((day) => (day === null ? null : { day, isTarget: day === date.day })),
      ),
    };
  }
  const columns =
    span === CalGridSpan.CENTERED
      ? Array.from({ length: 7 }, (_, i) => weekdayOf(addDays(date, i - 3)))
      : weekColumns(weekStart);
  const first =
    span === CalGridSpan.CENTERED
      ? addDays(date, -3)
      : addDays(date, -columns.indexOf(weekdayOf(date)));
  return {
    columns,
    rows: [
      Array.from({ length: 7 }, (_, i) => {
        const day = addDays(first, i);
        return { day: day.day, isTarget: isSameDate(day, date) };
      }),
    ],
  };
}

export function weekColumns(weekStart: CalWeekStart): CalWeekday[] {
  const first = weekStart === CalWeekStart.SUNDAY ? 0 : 1;
  return Array.from({ length: 7 }, (_, i) => ((first + i) % 7) as CalWeekday);
}

export function monthWeeks(date: Pick<CalDate, 'year' | 'month'>, weekStart: CalWeekStart) {
  const columns = weekColumns(weekStart);
  const lead = columns.indexOf(weekdayOf({ ...date, day: 1 }));
  const total = daysInMonth(date.year, date.month);
  const cells: (number | null)[] = [
    ...new Array<null>(lead).fill(null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
