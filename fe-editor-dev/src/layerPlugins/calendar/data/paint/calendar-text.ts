import {
  type BakeServices,
  pathBounds,
  type PathCommand,
} from '@makeit-pod/core/artwork/plugin/api';
import { italicFamily } from '@/lib/artwork/textEngine/fonts/italicFamily';
import { CalTextCase } from '../engine/calendar.enum';
import type { CalendarTextStyle } from '../schema';

export function casedText(text: string, style: CalendarTextStyle): string {
  if (style.textCase === CalTextCase.UPPER) return text.toUpperCase();
  if (style.textCase === CalTextCase.LOWER) return text.toLowerCase();
  return text;
}

interface CalTextRun {
  d: PathCommand[];
  width: number;
  height: number;
}

export interface CalTextLayout {
  (text: string, style: CalendarTextStyle, fontSize: number): Promise<CalTextRun>;
  capBand(style: CalendarTextStyle, fontSize: number): Promise<{ top: number; bottom: number }>;
}

const EMPTY: CalTextRun = { d: [], width: 0, height: 0 };
const DEFAULT_WEIGHT = 400;

export function createCalTextLayout(services: BakeServices): CalTextLayout {
  const cache = new Map<string, Promise<CalTextRun>>();
  const run = (text: string, style: CalendarTextStyle, fontSize: number) => {
    const weight = style.fontWeight ?? DEFAULT_WEIGHT;
    const letterSpacing = style.letterSpacing ?? 0;
    const family = style.italic ? italicFamily(style.fontFamily) : style.fontFamily;
    const key = `${family}:${weight}:${fontSize}:${letterSpacing}:${text}`;
    let found = cache.get(key);
    if (!found) {
      found = services.fontEngine
        .layoutText({
          font: { family, weight },
          fontSize,
          minFontSize: fontSize,
          text,
          letterSpacing,
          lineHeight: 100,
          mode: 'fix-box',
          align: 'start',
        })
        .then((r) => ({
          d: r.glyphs.flatMap((g) => g.path),
          width: Math.max(0, (r.lines[0]?.width ?? 0) - (letterSpacing / 100) * fontSize),
          height: r.metrics.ascent + r.metrics.descent,
        }))
        .catch(() => EMPTY);
      cache.set(key, found);
    }
    return found;
  };
  const capBand = async (style: CalendarTextStyle, fontSize: number) => {
    const h = await run('H', style, fontSize);
    const bounds = pathBounds(h.d);
    return bounds ? { top: bounds.minY, bottom: bounds.maxY } : { top: 0, bottom: h.height };
  };
  return Object.assign(run, { capBand });
}
