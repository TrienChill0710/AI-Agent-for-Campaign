import {
  type ArtworkLayerApiLayer,
  asRecord,
  clampOpacity,
  clampRange,
  hexColor,
  oneOf,
  parseTransform,
} from '@makeit-pod/core/artwork/plugin/api';
import {
  cloneCalendarConfig,
  createDefaultCalendarLayer,
  DEFAULT_CALENDAR_CHECKMARK,
  DEFAULT_CALENDAR_DATE,
  DEFAULT_CALENDAR_GRID,
  DEFAULT_CALENDAR_TEXT,
  DEFAULT_CALENDAR_WEEKEND,
  defaultCalendarConfig,
  generateCalendarLayerId,
} from './defaults';
import { parseIsoDate, toIsoDate } from './engine/calendar-date';
import {
  CAL_STYLES,
  CalCheckmarkShape,
  CalComponent,
  CalFontSizeMode,
  CalGridHeader,
  CalGridSpan,
  CalTextCase,
  CalWeekStart,
  CalWeekday,
} from './engine/calendar.enum';
import type {
  ArtworkCalendarLayer,
  CalendarCheckmark,
  CalendarCheckmarkUpload,
  CalendarConfig,
  CalendarGridConfig,
  CalendarGridLines,
  CalendarLineConfig,
  CalendarTextStyle,
  CalendarWeekend,
} from './schema';

const ALIGNS = ['start', 'center', 'end'] as const;
export const MIN_FONT_SIZE = 1;
export const MAX_FONT_SIZE = 1000;
const MAX_FORMAT_LENGTH = 120;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const optional = <K extends string, V>(key: K, value: V | undefined) =>
  (value === undefined ? {} : { [key]: value }) as Partial<Record<K, V>>;

const member = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  allowed.includes(value as T) ? (value as T) : undefined;

const inRange = (value: unknown, min: number, max: number): number | undefined =>
  finite(value) && value >= min && value <= max ? value : undefined;

function parseCalendarTextStyle(value: unknown, fallback: CalendarTextStyle): CalendarTextStyle {
  const raw = asRecord(value);
  const size = raw.fontSize;
  const fontSize =
    typeof size === 'number' && size >= MIN_FONT_SIZE && size <= MAX_FONT_SIZE
      ? size
      : raw.fontSize === CalFontSizeMode.AUTO
        ? CalFontSizeMode.AUTO
        : fallback.fontSize;
  return {
    fontFamily:
      typeof raw.fontFamily === 'string' && raw.fontFamily ? raw.fontFamily : fallback.fontFamily,
    ...(typeof raw.fontWeight === 'number'
      ? { fontWeight: clampRange(raw.fontWeight, 100, 900, 400) }
      : {}),
    fontSize,
    align: oneOf(raw.align, ALIGNS, fallback.align),
    color: hexColor(raw.color, fallback.color),
    ...optional('letterSpacing', inRange(raw.letterSpacing, -50, 200)),
    ...optional('textCase', member(raw.textCase, Object.values(CalTextCase))),
    ...optional('italic', raw.italic === true ? true : undefined),
  };
}

const MAX_UPLOAD_SRC = 2048;
const MAX_UPLOAD_NAME = 200;

function parseCheckmarkUpload(value: unknown): CalendarCheckmarkUpload | undefined {
  if (value === undefined || value === null) return undefined;
  const raw = asRecord(value);
  const { artworkAssetId, src, name, naturalWidth, naturalHeight } = raw;
  if (!Number.isInteger(artworkAssetId) || (artworkAssetId as number) <= 0) return undefined;
  if (typeof src !== 'string' || !src || src.length > MAX_UPLOAD_SRC) return undefined;
  const width = inRange(naturalWidth, 1, 100_000);
  const height = inRange(naturalHeight, 1, 100_000);
  if (width === undefined || height === undefined) return undefined;
  return {
    artworkAssetId: artworkAssetId as number,
    name: typeof name === 'string' ? name.slice(0, MAX_UPLOAD_NAME) : '',
    src,
    naturalWidth: width,
    naturalHeight: height,
  };
}

function parseCheckmark(value: unknown): CalendarCheckmark | null {
  if (value === null) return null;
  const raw = asRecord(value);
  const d = DEFAULT_CALENDAR_CHECKMARK;
  return {
    shape: oneOf(raw.shape, Object.values(CalCheckmarkShape), d.shape),
    ...optional('upload', parseCheckmarkUpload(raw.upload)),
    color: hexColor(raw.color, d.color),
    size: Math.round(clampRange(raw.size, 0, 100, d.size)),
    ...optional('aspect', inRange(raw.aspect, 0.1, 10)),
    ...optional('outline', inRange(raw.outline, 0.001, 0.5)),
    ...optional('rotation', inRange(raw.rotation, -360, 360)),
    ...optional('spanHeader', raw.spanHeader === true ? true : undefined),
  };
}

function parseLines(value: unknown): CalendarGridLines | null | undefined {
  if (value === null) return null;
  if (value === undefined) return undefined;
  const raw = asRecord(value);
  const width = inRange(raw.width, 0.01, 100);
  return width === undefined ? null : { color: hexColor(raw.color, '#A1A1AA'), width };
}

function parseLine(value: unknown): CalendarLineConfig {
  const dash = asRecord(value).dash;
  return Array.isArray(dash) &&
    dash.length === 2 &&
    dash.every((n) => finite(n) && n >= 0) &&
    dash[1] > 0
    ? { dash: [dash[0], dash[1]] }
    : {};
}

const WEEKDAYS = Object.values(CalWeekday).filter((v): v is CalWeekday => typeof v === 'number');

function parseWeekend(value: unknown): CalendarWeekend | null {
  if (value === null || value === undefined) return null;
  const raw = asRecord(value);
  const days = Array.isArray(raw.days)
    ? [...new Set(raw.days.filter((d): d is CalWeekday => WEEKDAYS.includes(d as CalWeekday)))]
    : [...DEFAULT_CALENDAR_WEEKEND.days];
  return { days, color: hexColor(raw.color, DEFAULT_CALENDAR_WEEKEND.color) };
}

function parseGrid(value: unknown, text: CalendarTextStyle): CalendarGridConfig {
  const raw = asRecord(value);
  return {
    weekStart: oneOf(raw.weekStart, Object.values(CalWeekStart), DEFAULT_CALENDAR_GRID.weekStart),
    weekText:
      raw.weekText === null || raw.weekText === undefined
        ? null
        : parseCalendarTextStyle(raw.weekText, text),
    checkmark:
      raw.checkmark === undefined
        ? { ...DEFAULT_CALENDAR_CHECKMARK }
        : parseCheckmark(raw.checkmark),
    weekend: parseWeekend(raw.weekend),
    ...optional('header', member(raw.header, Object.values(CalGridHeader))),
    ...optional('span', member(raw.span, Object.values(CalGridSpan))),
    ...optional('headerRatio', inRange(raw.headerRatio, 0.25, 4)),
    ...optional('lines', parseLines(raw.lines)),
  };
}

export function parseCalendarConfig(value: unknown, fallbackLinkId: string): CalendarConfig {
  const raw = asRecord(value);
  const component = oneOf(raw.component, Object.values(CalComponent), CalComponent.WEEKDAY);
  const d = defaultCalendarConfig(component, fallbackLinkId);
  const date = parseIsoDate(raw.date);
  const text = parseCalendarTextStyle(raw.text, DEFAULT_CALENDAR_TEXT);
  const styles = CAL_STYLES[component];
  return {
    component,
    date: date ? toIsoDate(date) : DEFAULT_CALENDAR_DATE,
    style: styles.length ? oneOf(raw.style, styles, d.style) : d.style,
    ...optional(
      'format',
      typeof raw.format === 'string' && raw.format && raw.format.length <= MAX_FORMAT_LENGTH
        ? raw.format
        : undefined,
    ),
    text,
    grid: component === CalComponent.GRID ? parseGrid(raw.grid, text) : null,
    ...(component === CalComponent.LINE ? { line: parseLine(raw.line) } : {}),
    personalize: {
      enabled: component !== CalComponent.LINE && asRecord(raw.personalize).enabled !== false,
    },
    linkId: typeof raw.linkId === 'string' && raw.linkId ? raw.linkId : fallbackLinkId,
  };
}

export function normalizeArtworkCalendarLayer(layer: ArtworkLayerApiLayer): ArtworkCalendarLayer {
  const config = (layer.config ?? {}) as Record<string, unknown>;
  const id = generateCalendarLayerId('id' in layer ? layer.id : undefined);
  const calendar = config.calendar === undefined ? null : parseCalendarConfig(config.calendar, id);
  const defaults = createDefaultCalendarLayer({
    id,
    x: layer.xCoordinate ?? 0,
    y: layer.yCoordinate ?? 0,
    zCoordinate: layer.zCoordinate ?? 1,
    component: calendar?.component,
  });

  return {
    ...defaults,
    serverId: 'id' in layer && typeof layer.id === 'number' ? layer.id : undefined,
    assetId: layer.assetId,
    name: typeof config.name === 'string' ? config.name : defaults.name,
    xCoordinate: layer.xCoordinate ?? defaults.xCoordinate,
    yCoordinate: layer.yCoordinate ?? defaults.yCoordinate,
    width: layer.width ?? defaults.width,
    height: layer.height ?? defaults.height,
    rotation: layer.rotation ?? defaults.rotation,
    opacity: clampOpacity(layer.opacity, defaults.opacity),
    zCoordinate: layer.zCoordinate ?? defaults.zCoordinate,
    transform: parseTransform(config.transform, defaults.transform),
    calendar: calendar ?? cloneCalendarConfig(defaults.calendar),
  };
}
