/** Persisted values: never rename one once layers are saved (pinned by the enum test). */

export enum CalComponent {
  WEEKDAY = 'weekday',
  DAY = 'day',
  MONTH = 'month',
  YEAR = 'year',
  GRID = 'grid',
  LINE = 'line',
}

export enum CalWeekdayStyle {
  FULL = 'full',
  SHORT = 'short',
  INITIAL = 'initial',
}

export enum CalDayStyle {
  NUMBER = 'number',
  PADDED = 'padded',
  ORDINAL = 'ordinal',
}

export enum CalMonthStyle {
  FULL = 'full',
  SHORT = 'short',
  NUMBER = 'number',
  PADDED = 'padded',
  ROMAN = 'roman',
}

export enum CalYearStyle {
  FULL = 'full',
  SHORT = 'short',
}

export type CalStyle = CalWeekdayStyle | CalDayStyle | CalMonthStyle | CalYearStyle;

export enum CalWeekStart {
  MONDAY = 'monday',
  SUNDAY = 'sunday',
}

export enum CalFontSizeMode {
  AUTO = 'auto',
}

export enum CalCheckmarkShape {
  CIRCLE = 'circle',
  HEART = 'heart',
  STAR = 'star',
  ROUNDED_SQUARE = 'rounded-square',
  DROPLET = 'droplet',
  QUATREFOIL = 'quatrefoil',
  SCALLOPED_SEAL = 'scalloped-seal',
  SPARKLE = 'sparkle',
  SPIKY_STAR = 'spiky-star',
  DIAMOND = 'diamond',
  PILL = 'pill',
}

export enum CalGridHeader {
  INITIAL = 'initial',
  TWO = 'two',
  SHORT = 'short',
}

export enum CalGridSpan {
  MONTH = 'month',
  WEEK = 'week',
  CENTERED = 'centered',
}

export enum CalTextCase {
  UPPER = 'upper',
  LOWER = 'lower',
}

export enum CalWeekday {
  SUNDAY = 0,
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
  SATURDAY = 6,
}

export const CAL_STYLES: Record<CalComponent, readonly CalStyle[]> = {
  [CalComponent.WEEKDAY]: Object.values(CalWeekdayStyle),
  [CalComponent.DAY]: Object.values(CalDayStyle),
  [CalComponent.MONTH]: Object.values(CalMonthStyle),
  [CalComponent.YEAR]: Object.values(CalYearStyle),
  [CalComponent.GRID]: [],
  [CalComponent.LINE]: [],
};
