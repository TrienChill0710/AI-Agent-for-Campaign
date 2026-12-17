import {
  aboutCentre,
  type BakeContext,
  contentGroupNode,
  type LayerBaker,
  layerGroupNode,
  mediaTypeFromUrl,
  type PathCommand,
  pathNode,
  patternImageAsset,
  rectPath,
  type RenderNode,
  roundedRectPath,
  transformPath,
  translateMat2D,
} from '@makeit-pod/core/artwork/plugin/api';
import { DEFAULT_CALENDAR_DATE, DEFAULT_CALENDAR_GRID } from './defaults';
import {
  type CalDate,
  formatCalendarPattern,
  formatCalendarText,
  formatGridHeader,
  gridLayout,
  parseIsoDate,
} from './engine/calendar-date';
import { CalComponent, CalFontSizeMode, CalGridHeader, CalGridSpan } from './engine/calendar.enum';
import { checkmarkPath, checkmarkScale, textOnMark } from './paint/calendar-checkmark';
import { type CalTextLayout, casedText, createCalTextLayout } from './paint/calendar-text';
import type {
  ArtworkCalendarLayer,
  CalendarCheckmark,
  CalendarConfig,
  CalendarTextStyle,
} from './schema';

const MEASURE_SIZE = 100;
const GRID_AUTO_FONT = 0.375;
const GRID_CELL_PAD = 0.15;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

class InkByColor {
  private readonly runs = new Map<string, PathCommand[]>();

  add(color: string, d: PathCommand[]) {
    if (!d.length) return;
    const list = this.runs.get(color) ?? [];
    list.push(...d);
    this.runs.set(color, list);
  }

  nodes(): RenderNode[] {
    return [...this.runs].map(([color, d]) => pathNode(d, { fill: { color } }));
  }
}

async function placeText(
  layout: CalTextLayout,
  text: string,
  style: CalendarTextStyle,
  fontSize: number,
  box: Box,
  pad: number,
): Promise<PathCommand[]> {
  const run = await layout(text, style, fontSize);
  if (!run.d.length) return [];
  const band = await layout.capBand(style, fontSize);
  const x =
    style.align === 'start'
      ? box.x + pad
      : style.align === 'end'
        ? box.x + box.width - pad - run.width
        : box.x + (box.width - run.width) / 2;
  const y = box.y + box.height / 2 - (band.top + band.bottom) / 2;
  return transformPath(run.d, translateMat2D(x, y));
}

async function autoFontSize(
  layout: CalTextLayout,
  text: string,
  style: CalendarTextStyle,
  box: Box,
): Promise<number> {
  const run = await layout(text, style, MEASURE_SIZE);
  if (!(run.width > 0) || !(run.height > 0)) return MEASURE_SIZE;
  return Math.min((box.width / run.width) * MEASURE_SIZE, (box.height / run.height) * MEASURE_SIZE);
}

function calendarText(config: CalendarConfig, date: CalDate): string {
  const text = config.format
    ? formatCalendarPattern(config.format, date)
    : formatCalendarText(config.component, config.style, date);
  return casedText(text, config.text);
}

async function textComponentNodes(
  config: CalendarConfig,
  date: CalDate,
  box: Box,
  layout: CalTextLayout,
): Promise<RenderNode[]> {
  const text = calendarText(config, date);
  const { text: style } = config;
  const fontSize =
    style.fontSize === CalFontSizeMode.AUTO
      ? await autoFontSize(layout, text, style, box)
      : style.fontSize;
  const ink = new InkByColor();
  ink.add(style.color, await placeText(layout, text, style, fontSize, box, 0));
  return ink.nodes();
}

function linePath(box: Box, dash?: readonly [number, number]): PathCommand[] {
  const horizontal = box.width >= box.height;
  const length = horizontal ? box.width : box.height;
  const thickness = horizontal ? box.height : box.width;
  if (!dash || !(thickness > 0)) return rectPath(box.x, box.y, box.width, box.height);
  const on = dash[0] * thickness + thickness;
  const period = (dash[0] + dash[1]) * thickness;
  const path: PathCommand[] = [];
  for (let start = 0; start + on <= length + 1e-6 && period > 0; start += period) {
    const piece = horizontal
      ? roundedRectPath(on, thickness, thickness / 2)
      : roundedRectPath(thickness, on, thickness / 2);
    const at = horizontal
      ? translateMat2D(box.x + start, box.y)
      : translateMat2D(box.x, box.y + start);
    path.push(...transformPath(piece, at));
  }
  return path;
}

const cellFontSize = (style: CalendarTextStyle, cell: number) =>
  style.fontSize === CalFontSizeMode.AUTO ? cell * GRID_AUTO_FONT : style.fontSize;

function uploadNode(
  mark: CalendarCheckmark,
  cx: number,
  cy: number,
  width: number,
  height: number,
  { assets, omitted, services }: BakeContext,
  layerId: string,
): RenderNode | null {
  const { upload } = mark;
  const stored = upload ? patternImageAsset(upload.artworkAssetId, upload.src, services) : null;
  if (!upload || !stored) {
    omitted.push({ layerId, reason: 'calendar checkmark is not a stored image' });
    return null;
  }
  const isVector = (stored.mediaType ?? mediaTypeFromUrl(upload.src)) === 'image/svg+xml';
  const asset = isVector ? { ...stored, recolor: { hex: mark.color } } : stored;
  const fit = Math.min(width / upload.naturalWidth, height / upload.naturalHeight);
  const w = upload.naturalWidth * fit;
  const h = upload.naturalHeight * fit;
  const rotation = mark.rotation ?? 0;
  const image: RenderNode = {
    kind: 'image',
    transform: [1, 0, 0, 1, cx - w / 2, cy - h / 2],
    opacity: 1,
    composite: 'source-over',
    assetId: assets.add(asset, upload.src),
    width: w,
    height: h,
  };
  if (!rotation) return image;
  return {
    kind: 'group',
    transform: aboutCentre(cx, cy, rotation, false, false),
    opacity: 1,
    composite: 'source-over',
    children: [image],
  };
}

function checkmarkNode(
  mark: CalendarCheckmark,
  cx: number,
  cy: number,
  cellMin: number,
  context: BakeContext,
  layerId: string,
): { node: RenderNode | null; filled: boolean } {
  const width = cellMin * checkmarkScale(mark.size);
  const height = width / (mark.aspect ?? 1);
  if (mark.upload) {
    return { node: uploadNode(mark, cx, cy, width, height, context, layerId), filled: false };
  }
  const d = checkmarkPath(mark.shape, cx, cy, width, height, mark.rotation ?? 0);
  if (mark.outline) {
    return {
      node: pathNode(d, { stroke: { color: mark.color, width: mark.outline * width } }),
      filled: false,
    };
  }
  return { node: pathNode(d, { fill: { color: mark.color } }), filled: true };
}

async function gridNodes(
  config: CalendarConfig,
  date: CalDate,
  box: Box,
  layout: CalTextLayout,
  context: BakeContext,
  layerId: string,
): Promise<RenderNode[]> {
  const grid = config.grid ?? DEFAULT_CALENDAR_GRID;
  const { columns, rows } = gridLayout(date, grid.weekStart, grid.span ?? CalGridSpan.MONTH);
  const ratio = grid.headerRatio ?? 1;
  const cellWidth = box.width / 7;
  const rowHeight = box.height / (rows.length + ratio);
  const headerHeight = rowHeight * ratio;
  const bodyTop = box.y + headerHeight;
  const cellMin = Math.min(cellWidth, rowHeight);
  const pad = cellWidth * GRID_CELL_PAD;
  const dateStyle = config.text;
  const weekStyle = grid.weekText ?? dateStyle;
  const weekend = new Set(grid.weekend?.days ?? []);
  const colorOf = (column: number, style: CalendarTextStyle) =>
    grid.weekend && weekend.has(columns[column]) ? grid.weekend.color : style.color;
  const headerCell = (column: number): Box => ({
    x: box.x + column * cellWidth,
    y: box.y,
    width: cellWidth,
    height: headerHeight,
  });
  const bodyCell = (row: number, column: number): Box => ({
    x: box.x + column * cellWidth,
    y: bodyTop + row * rowHeight,
    width: cellWidth,
    height: rowHeight,
  });

  const rules: RenderNode[] = [];
  if (grid.lines) {
    const { color, width } = grid.lines;
    const d: PathCommand[] = [];
    for (let row = 0; row <= rows.length; row += 1) {
      d.push(...rectPath(box.x, bodyTop + row * rowHeight - width / 2, box.width, width));
    }
    for (let column = 0; column <= 7; column += 1) {
      d.push(
        ...rectPath(
          box.x + column * cellWidth - width / 2,
          bodyTop,
          width,
          rows.length * rowHeight,
        ),
      );
    }
    rules.push(pathNode(d, { fill: { color } }));
  }

  const marks: RenderNode[] = [];
  let markedColumn = -1;
  let markFilled = false;
  const mark = grid.checkmark;
  for (const [row, week] of rows.entries()) {
    const column = week.findIndex((cell) => cell?.isTarget);
    if (column < 0 || !mark) continue;
    const at = bodyCell(row, column);
    const cx = at.x + at.width / 2;
    const dateCy = at.y + at.height / 2;
    const headerCy = headerCell(column).y + headerHeight / 2;
    const cy = mark.spanHeader && row === 0 ? (headerCy + dateCy) / 2 : dateCy;
    const { node, filled } = checkmarkNode(mark, cx, cy, cellMin, context, layerId);
    if (node) marks.push(node);
    markedColumn = column;
    markFilled = filled;
  }

  const ink = new InkByColor();
  const weekSize = cellFontSize(weekStyle, cellMin);
  const header = grid.header ?? CalGridHeader.INITIAL;
  for (const [column, weekday] of columns.entries()) {
    const label = casedText(formatGridHeader(weekday, header), weekStyle);
    let color = colorOf(column, weekStyle);
    if (mark?.spanHeader && markFilled && column === markedColumn) {
      color = textOnMark(mark.color, color);
    }
    ink.add(color, await placeText(layout, label, weekStyle, weekSize, headerCell(column), pad));
  }
  const dateSize = cellFontSize(dateStyle, cellMin);
  for (const [row, week] of rows.entries()) {
    for (const [column, cell] of week.entries()) {
      if (cell === null) continue;
      let color = colorOf(column, dateStyle);
      if (cell.isTarget && mark && markFilled) color = textOnMark(mark.color, color);
      const text = casedText(String(cell.day), dateStyle);
      ink.add(
        color,
        await placeText(layout, text, dateStyle, dateSize, bodyCell(row, column), pad),
      );
    }
  }
  return [...rules, ...marks, ...ink.nodes()];
}

const calendarDateOf = (config: CalendarConfig): CalDate =>
  parseIsoDate(config.date) ?? (parseIsoDate(DEFAULT_CALENDAR_DATE) as CalDate);

async function contentNodes(
  config: CalendarConfig,
  date: CalDate,
  box: Box,
  layout: CalTextLayout,
  context: BakeContext,
  layerId: string,
): Promise<RenderNode[]> {
  if (config.component === CalComponent.GRID) {
    return gridNodes(config, date, box, layout, context, layerId);
  }
  if (config.component === CalComponent.LINE) {
    return [pathNode(linePath(box, config.line?.dash), { fill: { color: config.text.color } })];
  }
  return textComponentNodes(config, date, box, layout);
}

export const bakeCalendarLayer: LayerBaker<ArtworkCalendarLayer> = async (layer, context) => {
  const { calendar: config, width, height } = layer;
  const date = calendarDateOf(config);
  const box = { x: 0, y: 0, width, height };
  const layout = createCalTextLayout(context.services);
  const children = await contentNodes(config, date, box, layout, context, layer.id);
  return layerGroupNode(layer, [contentGroupNode(children)]);
};
