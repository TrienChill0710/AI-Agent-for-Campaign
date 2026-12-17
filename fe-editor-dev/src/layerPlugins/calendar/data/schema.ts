import type { ArtworkLayerModelBase } from '@makeit-pod/core/artwork/plugin/api';
import type {
  CalCheckmarkShape,
  CalComponent,
  CalFontSizeMode,
  CalGridHeader,
  CalGridSpan,
  CalStyle,
  CalTextCase,
  CalWeekStart,
  CalWeekday,
} from './engine/calendar.enum';

export const CALENDAR_TYPE = 'CALENDAR' as const;
export const CALENDAR_API_TYPE = 'CALENDAR' as const;

export type CalTextAlign = 'start' | 'center' | 'end';

export interface CalendarTextStyle {
  fontFamily: string;
  fontWeight?: number;
  fontSize: number | CalFontSizeMode.AUTO;
  align: CalTextAlign;
  color: string;
  letterSpacing?: number;
  textCase?: CalTextCase;
  italic?: boolean;
}

export interface CalendarCheckmarkUpload {
  artworkAssetId: number;
  name: string;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface CalendarCheckmark {
  shape: CalCheckmarkShape;
  upload?: CalendarCheckmarkUpload;
  color: string;
  size: number;
  aspect?: number;
  outline?: number;
  rotation?: number;
  spanHeader?: boolean;
}

export interface CalendarGridLines {
  color: string;
  width: number;
}

export interface CalendarWeekend {
  days: CalWeekday[];
  color: string;
}

export interface CalendarGridConfig {
  weekStart: CalWeekStart;
  weekText: CalendarTextStyle | null;
  checkmark: CalendarCheckmark | null;
  weekend: CalendarWeekend | null;
  header?: CalGridHeader;
  span?: CalGridSpan;
  headerRatio?: number;
  lines?: CalendarGridLines | null;
}

export interface CalendarLineConfig {
  dash?: readonly [number, number];
}

export interface CalendarConfig {
  component: CalComponent;
  date: string;
  style: CalStyle;
  format?: string;
  text: CalendarTextStyle;
  grid: CalendarGridConfig | null;
  line?: CalendarLineConfig;
  personalize: { enabled: boolean };
  linkId: string;
}

export interface ArtworkCalendarLayer extends ArtworkLayerModelBase {
  type: typeof CALENDAR_TYPE;
  opacity: number;
  transform: { flipX: boolean; flipY: boolean };
  calendar: CalendarConfig;
}

export function isArtworkCalendarLayer(layer: unknown): layer is ArtworkCalendarLayer {
  const record = layer as Record<string, unknown> | null;
  return record?.type === CALENDAR_TYPE && 'calendar' in record;
}

declare module '@makeit-pod/core/artwork/plugin/kinds' {
  interface ArtworkLayerKindMap {
    calendar: ArtworkCalendarLayer;
  }
}
