import { toRenderColor } from '@makeit-pod/core/artwork/plugin/api';
import { pathBounds } from '@makeit-pod/core/artwork/engines/layerKit/path-math';
import { describe, expect, it } from 'vitest';
import { patchCalendarGrid } from '../data/commands';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { RenderGroupNode } from '@makeit-pod/core/renderSpec/schema/node';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import type { BakeServices } from '@makeit-pod/core/artwork/plugin/api';
import { bakeCalendarLayer } from '../data/bake';
import { createCalTextLayout } from '../data/paint/calendar-text';
import {
  CalCheckmarkShape,
  CalComponent,
  CalFontSizeMode,
  CalWeekday,
} from '../data/engine/calendar.enum';
import { bakeLayer, makeLayer, services } from './fixtures';

const fillOf = (color: string) => ({ type: 'solid', color: toRenderColor(color, 100) });
const glyphCount = (d: readonly { type: string }[]) => d.filter((c) => c.type === 'M').length;

describe('bakeCalendarLayer', () => {
  it('draws a single component as one line filling the box (auto size), centred', async () => {
    const layer = { ...makeLayer(CalComponent.WEEKDAY), width: 300, height: 100 };
    const { children } = await bakeLayer(layer);
    expect(children).toHaveLength(1);
    expect(children[0].fill).toEqual(fillOf('#000000'));
    // "Tuesday": 7 glyphs, as wide as the box.
    expect(glyphCount(children[0].d)).toBe(7);
    const bounds = pathBounds(children[0].d);
    expect(bounds?.minX).toBeCloseTo(0);
    expect(bounds?.maxX).toBeCloseTo(300);
  });

  it('fits a tall-enough line to the box height and centres it', async () => {
    const layer = { ...makeLayer(CalComponent.WEEKDAY), width: 700, height: 100 };
    const bounds = pathBounds((await bakeLayer(layer)).children[0].d);
    // Ascent + descent = the box height (size 100): "Tuesday" is 350 wide, centred.
    expect(bounds?.minX).toBeCloseTo(175);
    expect(bounds?.maxX).toBeCloseTo(525);
  });

  it('keeps a manual size and aligns it', async () => {
    const base = makeLayer(CalComponent.YEAR);
    const layer = {
      ...base,
      calendar: {
        ...base.calendar,
        text: { ...base.calendar.text, fontSize: 40, align: 'end' as const },
      },
    };
    const { children } = await bakeLayer(layer);
    const bounds = pathBounds(children[0].d);
    // "2026" at 40: four 20-wide glyphs, flush right.
    expect(bounds?.maxX).toBeCloseTo(700);
    expect(bounds?.minX).toBeCloseTo(620);
  });

  it('draws the grid: header, every day, one mark under the chosen day', async () => {
    const { children } = await bakeLayer(makeLayer(CalComponent.GRID));
    const [mark, ...text] = children;
    expect(mark.fill).toEqual(fillOf('#000000'));
    const glyphs = text.reduce((sum, node) => sum + glyphCount(node.d), 0);
    // 7 header letters + 1..30 (9 one-digit, 21 two-digit).
    expect(glyphs).toBe(7 + 9 + 21 * 2);
    // The chosen day turns white on the black mark.
    expect(text.map((node) => node.fill)).toContainEqual(fillOf('#FFFFFF'));
  });

  it('colours the highlighted weekdays and drops the mark when removed', async () => {
    const grid = makeLayer(CalComponent.GRID);
    const layer = patchCalendarGrid(grid, {
      checkmark: null,
      weekend: { days: [CalWeekday.SATURDAY, CalWeekday.SUNDAY], color: '#EB2F96' },
    });
    const { children } = await bakeLayer(layer);
    expect(children.map((node) => node.fill)).toEqual([fillOf('#000000'), fillOf('#EB2F96')]);
    const pink = children[1];
    // September 2026: header S S, then 5, 6 and six two-digit weekend days.
    expect(glyphCount(pink.d)).toBe(2 + 2 + 6 * 2);
  });

  it('uses its own week text style when set', async () => {
    const grid = makeLayer(CalComponent.GRID);
    const layer = patchCalendarGrid(grid, {
      checkmark: null,
      weekText: { ...grid.calendar.text, fontSize: CalFontSizeMode.AUTO, color: '#123456' },
    });
    const { children } = await bakeLayer(layer);
    const header = children.find(
      (node) => node.fill && JSON.stringify(node.fill) === JSON.stringify(fillOf('#123456')),
    );
    expect(header && glyphCount(header.d)).toBe(7);
  });

  it('draws an uploaded mark as its image, an SVG in the mark colour', async () => {
    const grid = makeLayer(CalComponent.GRID);
    const upload = {
      artworkAssetId: 7,
      name: 'Star',
      src: 'https://cdn.example.com/star.svg',
      naturalWidth: 200,
      naturalHeight: 100,
    };
    const layer = patchCalendarGrid(grid, {
      checkmark: { shape: CalCheckmarkShape.CIRCLE, color: '#FF0000', size: 100, upload },
    });
    const context = createBakeContext(artworkLayerSet, services);
    const node = (await bakeCalendarLayer(layer, context)) as RenderGroupNode;
    const [mark, ...text] = (node.children[0] as RenderGroupNode).children;
    expect(mark).toMatchObject({ kind: 'image' });
    // Contain-fit: the image keeps its 2:1.
    const { width, height } = mark as { width: number; height: number };
    expect(width / height).toBeCloseTo(2);
    const asset = Object.values(context.assets.entries)[0];
    expect(asset).toMatchObject({ recolor: { hex: '#FF0000' } });
    // No contrast on an image: the chosen day keeps its colour.
    expect(text.map((child) => (child as { fill?: unknown }).fill)).not.toContainEqual(
      fillOf('#FFFFFF'),
    );
  });
});

describe('italic text', () => {
  it('lays an italic style out in the italic family', async () => {
    const families: string[] = [];
    const layout = createCalTextLayout({
      ...services,
      fontEngine: {
        layoutText: async (input: { font: { family: string } }) => {
          families.push(input.font.family);
          return (services.fontEngine.layoutText as (i: unknown) => Promise<unknown>)(input);
        },
      },
    } as unknown as BakeServices);
    const base = makeLayer(CalComponent.MONTH).calendar.text;
    await layout('March', { ...base, fontFamily: 'Playfair Display', italic: true }, 20);
    await layout('March', { ...base, fontFamily: 'Playfair Display' }, 20);
    expect(families).toEqual(['Playfair Display Italic', 'Playfair Display']);
  });
});
