import { generateLayerId } from '@makeit-pod/core/artwork/plugin/api';
import {
  CAL_STYLES,
  CalCheckmarkShape,
  CalComponent,
  CalFontSizeMode,
  CalWeekStart,
  CalWeekday,
} from './engine/calendar.enum';
import type {
  ArtworkCalendarLayer,
  CalendarConfig,
  CalendarGridConfig,
  CalendarTextStyle,
  CalendarWeekend,
} from './schema';

export const CALENDAR_ID_PREFIX = 'calendar';

export const DEFAULT_CALENDAR_DATE = '2026-09-08';

export const DEFAULT_CALENDAR_TEXT: CalendarTextStyle = {
  fontFamily: 'Inter',
  fontSize: CalFontSizeMode.AUTO,
  align: 'center',
  color: '#000000',
};

export const DEFAULT_CALENDAR_CHECKMARK = {
  shape: CalCheckmarkShape.CIRCLE,
  color: '#000000',
  size: 30,
} as const;

export const DEFAULT_CALENDAR_WEEKEND: CalendarWeekend = {
  days: [CalWeekday.SATURDAY, CalWeekday.SUNDAY],
  color: '#EB2F96',
};

export const DEFAULT_CALENDAR_GRID: CalendarGridConfig = {
  weekStart: CalWeekStart.MONDAY,
  weekText: null,
  checkmark: { ...DEFAULT_CALENDAR_CHECKMARK },
  weekend: null,
};

export const CALENDAR_COMPONENT_LABELS: Record<CalComponent, string> = {
  [CalComponent.WEEKDAY]: 'Weekday',
  [CalComponent.DAY]: 'Day',
  [CalComponent.MONTH]: 'Month',
  [CalComponent.YEAR]: 'Year',
  [CalComponent.GRID]: 'Date grid',
  [CalComponent.LINE]: 'Line',
};

const CALENDAR_COMPONENT_ASPECT: Record<CalComponent, number> = {
  [CalComponent.WEEKDAY]: 3,
  [CalComponent.DAY]: 1.5,
  [CalComponent.MONTH]: 3,
  [CalComponent.YEAR]: 2,
  [CalComponent.GRID]: 245 / 194,
  [CalComponent.LINE]: 40,
};

function cloneCalendarGrid(grid: CalendarGridConfig | null): CalendarGridConfig | null {
  if (!grid) return null;
  return {
    weekStart: grid.weekStart,
    weekText: grid.weekText ? { ...grid.weekText } : null,
    checkmark: grid.checkmark
      ? {
          ...grid.checkmark,
          ...(grid.checkmark.upload ? { upload: { ...grid.checkmark.upload } } : {}),
        }
      : null,
    weekend: grid.weekend ? { ...grid.weekend, days: [...grid.weekend.days] } : null,
    ...(grid.header ? { header: grid.header } : {}),
    ...(grid.span ? { span: grid.span } : {}),
    ...(grid.headerRatio !== undefined ? { headerRatio: grid.headerRatio } : {}),
    ...(grid.lines !== undefined ? { lines: grid.lines ? { ...grid.lines } : null } : {}),
  };
}

export function cloneCalendarConfig(config: CalendarConfig): CalendarConfig {
  return {
    ...config,
    text: { ...config.text },
    grid: cloneCalendarGrid(config.grid),
    ...(config.line ? { line: { ...config.line } } : {}),
    personalize: { ...config.personalize },
  };
}

export function defaultCalendarConfig(component: CalComponent, linkId: string): CalendarConfig {
  return {
    component,
    date: DEFAULT_CALENDAR_DATE,
    style: CAL_STYLES[component][0] ?? CAL_STYLES[CalComponent.WEEKDAY][0],
    text: { ...DEFAULT_CALENDAR_TEXT },
    grid: component === CalComponent.GRID ? cloneCalendarGrid(DEFAULT_CALENDAR_GRID) : null,
    ...(component === CalComponent.LINE ? { line: {} } : {}),
    personalize: { enabled: component !== CalComponent.LINE },
    linkId,
  };
}

export function generateCalendarLayerId(rawId?: string | number): string {
  return generateLayerId(CALENDAR_ID_PREFIX, rawId);
}

export function createDefaultCalendarLayer({
  id,
  x,
  y,
  zCoordinate,
  width = 360,
  height = 120,
  component = CalComponent.WEEKDAY,
}: {
  id?: string;
  x: number;
  y: number;
  zCoordinate: number;
  width?: number;
  height?: number;
  component?: CalComponent;
}): ArtworkCalendarLayer {
  const layerId = id ?? generateCalendarLayerId();
  return {
    id: layerId,
    type: 'CALENDAR',
    name: CALENDAR_COMPONENT_LABELS[component],
    xCoordinate: x,
    yCoordinate: y,
    width,
    height,
    zCoordinate,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    calendar: defaultCalendarConfig(component, layerId),
  };
}

export function createCalendarLayerInBox(
  box: { x: number; y: number; width: number; height: number },
  component: CalComponent,
): ArtworkCalendarLayer {
  const aspect = CALENDAR_COMPONENT_ASPECT[component];
  const width = Math.round(Math.min(box.width, box.height * aspect));
  const height = Math.round(width / aspect);
  return createDefaultCalendarLayer({
    x: Math.round(box.x + (box.width - width) / 2),
    y: Math.round(box.y + (box.height - height) / 2),
    zCoordinate: 0,
    width,
    height,
    component,
  });
}
