import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { generateLayerId } from '@makeit-pod/core/artwork/plugin/api';
import { createDefaultCalendarLayer, generateCalendarLayerId } from '../data/defaults';
import { CalComponent, CalFontSizeMode } from '../data/engine/calendar.enum';
import type { ArtworkCalendarLayer, CalendarConfig, CalendarTextStyle } from '../data/schema';
import type { CalendarTemplate, TemplatePart, TemplateRect, TemplateText } from '../data/templates';

type Box = { x: number; y: number; width: number; height: number };

const round = (value: number) => Math.round(value * 100) / 100;

function textStyle(text: TemplateText, scale: number): CalendarTextStyle {
  return {
    fontFamily: text.font,
    fontWeight: text.weight ?? 400,
    fontSize: text.size === undefined ? CalFontSizeMode.AUTO : round(text.size * scale),
    align: text.align ?? 'center',
    color: text.color,
    ...(text.spacing ? { letterSpacing: text.spacing } : {}),
    ...(text.textCase ? { textCase: text.textCase } : {}),
    ...(text.italic ? { italic: true } : {}),
  };
}

function calendarPart(
  component: CalComponent,
  rect: TemplateRect,
  scale: number,
  zCoordinate: number,
  config: (base: CalendarConfig) => CalendarConfig,
  rotation = 0,
): ArtworkCalendarLayer {
  const [x, y, width, height] = rect;
  const layer = createDefaultCalendarLayer({
    x: round(x * scale),
    y: round(y * scale),
    width: round(width * scale),
    height: round(height * scale),
    zCoordinate,
    component,
  });
  return { ...layer, rotation, calendar: config(layer.calendar) };
}

function buildPart(
  part: TemplatePart,
  template: CalendarTemplate,
  linkId: string,
  scale: number,
  zCoordinate: number,
): SelectableArtworkLayer {
  const linked = (base: CalendarConfig): CalendarConfig => ({
    ...base,
    date: template.date,
    linkId,
  });

  switch (part.part) {
    case 'text':
      return calendarPart(
        part.component,
        part.box,
        scale,
        zCoordinate,
        (base) => ({
          ...linked(base),
          style: part.style,
          ...(part.format ? { format: part.format } : {}),
          text: textStyle(part.text, scale),
        }),
        part.rotation,
      );
    case 'grid':
      return calendarPart(CalComponent.GRID, part.box, scale, zCoordinate, (base) => ({
        ...linked(base),
        text: textStyle(part.dateText, scale),
        grid: {
          weekStart: part.weekStart,
          weekText: part.weekText ? textStyle(part.weekText, scale) : null,
          checkmark: part.checkmark ? { ...part.checkmark } : null,
          weekend: null,
          ...(part.header ? { header: part.header } : {}),
          ...(part.span ? { span: part.span } : {}),
          ...(part.headerRatio ? { headerRatio: part.headerRatio } : {}),
          ...(part.lines
            ? { lines: { color: part.lines.color, width: round(part.lines.width * scale) } }
            : {}),
        },
      }));
    case 'line':
      return calendarPart(CalComponent.LINE, part.box, scale, zCoordinate, (base) => ({
        ...linked(base),
        text: { ...base.text, color: part.color },
        line: part.dash ? { dash: part.dash } : {},
      }));
    case 'label': {
      const [x, y, width, height] = part.box;
      const layer = createDefaultArtworkTextLayer({
        x: round(x * scale),
        y: round(y * scale),
        zCoordinate,
      });
      return {
        ...layer,
        width: round(width * scale),
        height: round(height * scale),
        content: { ...layer.content, text: part.content },
        font: {
          family: part.text.font,
          weight: part.text.weight ?? 400,
          size: round((part.text.size ?? height) * scale),
        },
        layout: { ...layer.layout, mode: 'fix-box', align: part.text.align ?? 'center' },
        fill: { ...layer.fill, color: part.text.color },
      };
    }
  }
}

export function buildCalendarTemplate(
  template: CalendarTemplate,
  placement: Box,
): ArtworkObjectLayer {
  const side = Math.round(Math.min(placement.width, placement.height));
  const scale = side / template.size;
  const linkId = generateCalendarLayerId();
  const layers = template.parts.map((part, index) =>
    buildPart(part, template, linkId, scale, index + 1),
  );
  return {
    id: generateLayerId('object'),
    type: 'OBJECT',
    mode: 'object',
    objectRole: 'group',
    name: template.name,
    xCoordinate: Math.round(placement.x + (placement.width - side) / 2),
    yCoordinate: Math.round(placement.y + (placement.height - side) / 2),
    width: side,
    height: side,
    naturalWidth: side,
    naturalHeight: side,
    zCoordinate: 0,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}
