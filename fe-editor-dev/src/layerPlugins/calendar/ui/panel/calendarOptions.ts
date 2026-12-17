import {
  CalCheckmarkShape,
  CalComponent,
  CalDayStyle,
  CalMonthStyle,
  type CalStyle,
  CalWeekStart,
  CalWeekday,
  CalWeekdayStyle,
  CalYearStyle,
} from '../../data/engine/calendar.enum';

interface Option<T> {
  value: T;
  label: string;
}

export const CAL_STYLE_OPTIONS: Record<CalComponent, Option<CalStyle>[]> = {
  [CalComponent.WEEKDAY]: [
    { value: CalWeekdayStyle.FULL, label: 'Full name' },
    { value: CalWeekdayStyle.SHORT, label: 'Short name' },
    { value: CalWeekdayStyle.INITIAL, label: 'Initial' },
  ],
  [CalComponent.DAY]: [
    { value: CalDayStyle.NUMBER, label: 'Number' },
    { value: CalDayStyle.PADDED, label: 'Padded number' },
    { value: CalDayStyle.ORDINAL, label: 'Ordinal' },
  ],
  [CalComponent.MONTH]: [
    { value: CalMonthStyle.FULL, label: 'Full name' },
    { value: CalMonthStyle.SHORT, label: 'Short name' },
    { value: CalMonthStyle.NUMBER, label: 'Number' },
    { value: CalMonthStyle.PADDED, label: 'Padded number' },
    { value: CalMonthStyle.ROMAN, label: 'Roman numeral' },
  ],
  [CalComponent.YEAR]: [
    { value: CalYearStyle.FULL, label: 'Full year' },
    { value: CalYearStyle.SHORT, label: 'Short year' },
  ],
  [CalComponent.GRID]: [],
  [CalComponent.LINE]: [],
};

export const CAL_WEEK_START_OPTIONS: Option<CalWeekStart>[] = [
  { value: CalWeekStart.MONDAY, label: 'Monday' },
  { value: CalWeekStart.SUNDAY, label: 'Sunday' },
];

export const CAL_WEEKDAY_OPTIONS: Option<CalWeekday>[] = [
  { value: CalWeekday.MONDAY, label: 'Monday' },
  { value: CalWeekday.TUESDAY, label: 'Tuesday' },
  { value: CalWeekday.WEDNESDAY, label: 'Wednesday' },
  { value: CalWeekday.THURSDAY, label: 'Thursday' },
  { value: CalWeekday.FRIDAY, label: 'Friday' },
  { value: CalWeekday.SATURDAY, label: 'Saturday' },
  { value: CalWeekday.SUNDAY, label: 'Sunday' },
];

export const CAL_CHECKMARK_OPTIONS: Option<CalCheckmarkShape>[] = [
  { value: CalCheckmarkShape.CIRCLE, label: 'Circle' },
  { value: CalCheckmarkShape.HEART, label: 'Heart' },
  { value: CalCheckmarkShape.STAR, label: 'Star' },
  { value: CalCheckmarkShape.ROUNDED_SQUARE, label: 'Rounded square' },
  { value: CalCheckmarkShape.DROPLET, label: 'Droplet' },
  { value: CalCheckmarkShape.QUATREFOIL, label: 'Quatrefoil' },
  { value: CalCheckmarkShape.SCALLOPED_SEAL, label: 'Scalloped seal' },
  { value: CalCheckmarkShape.SPARKLE, label: 'Sparkle' },
  { value: CalCheckmarkShape.SPIKY_STAR, label: 'Spiky star' },
  { value: CalCheckmarkShape.DIAMOND, label: 'Diamond' },
];

const HIDDEN_CHECKMARK_LABELS: Partial<Record<CalCheckmarkShape, string>> = {
  [CalCheckmarkShape.PILL]: 'Pill',
};

export const checkmarkLabel = (shape: CalCheckmarkShape) =>
  CAL_CHECKMARK_OPTIONS.find((option) => option.value === shape)?.label ??
  HIDDEN_CHECKMARK_LABELS[shape] ??
  '';

export const weekdaysLabel = (days: readonly CalWeekday[]) =>
  CAL_WEEKDAY_OPTIONS.filter((o) => days.includes(o.value))
    .map((o) => o.label)
    .join(', ');
