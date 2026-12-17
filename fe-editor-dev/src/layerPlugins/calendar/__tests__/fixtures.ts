import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import type { RenderGroupNode, RenderPathNode } from '@makeit-pod/core/renderSpec/schema/node';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { bakeCalendarLayer } from '../data/bake';
import { createDefaultCalendarLayer } from '../data/defaults';
import type { CalComponent } from '../data/engine/calendar.enum';
import type { ArtworkCalendarLayer, CalendarConfig } from '../data/schema';

/** Square glyphs half the font size wide; ascent 0.8, descent 0.2 of the size. */
export const services = {
  fontEngine: {
    layoutText: async ({ text, fontSize }: { text: string; fontSize: number }) => {
      const w = fontSize / 2;
      return {
        glyphs: [...text].map((char, i) => ({
          glyphId: i,
          char,
          x: i * w,
          y: 0,
          advance: w,
          path: [
            { type: 'M', x: i * w, y: 0 },
            { type: 'L', x: i * w + w, y: 0 },
            { type: 'L', x: i * w + w, y: w },
            { type: 'Z' },
          ],
        })),
        lines: [{ start: 0, end: text.length, width: text.length * w }],
        bounds: { x: 0, y: 0, width: text.length * w, height: fontSize },
        metrics: { ascent: fontSize * 0.8, descent: fontSize * 0.2, lineHeightPx: fontSize },
      };
    },
  },
  imageSize: () => null,
} as unknown as BakeServices;

export function makeLayer(
  component: CalComponent,
  patch: Partial<CalendarConfig> = {},
): ArtworkCalendarLayer {
  const base = createDefaultCalendarLayer({
    x: 0,
    y: 0,
    zCoordinate: 1,
    component,
    width: 700,
    height: 600,
  });
  return { ...base, calendar: { ...base.calendar, ...patch } };
}

export async function bakeLayer(layer: ArtworkCalendarLayer) {
  const node = (await bakeCalendarLayer(
    layer,
    createBakeContext(artworkLayerSet, services),
  )) as RenderGroupNode;
  const children = (node.children[0] as RenderGroupNode).children as RenderPathNode[];
  return { node, children };
}
