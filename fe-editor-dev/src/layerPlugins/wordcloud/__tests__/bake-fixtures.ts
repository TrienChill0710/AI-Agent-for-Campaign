import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import type { RenderGroupNode, RenderPathNode } from '@makeit-pod/core/renderSpec/schema/node';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { bakeWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/bake';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';

/** One 50×70 box glyph per character, 55 px apart (a space has no outline). */
const boxGlyph = (x: number) => [
  { type: 'M', x, y: -70 },
  { type: 'L', x: x + 50, y: -70 },
  { type: 'L', x: x + 50, y: 0 },
  { type: 'L', x, y: 0 },
  { type: 'Z' },
];

export const calls: string[] = [];

/** Bake services whose font engine lays any text out as box glyphs. */
export const services = {
  fontEngine: {
    layoutText: async ({ text }: { text: string }) => {
      calls.push(text);
      return {
        glyphs: [...text].map((char, i) => ({
          glyphId: i + 1,
          char,
          x: i * 55,
          y: 0,
          advance: 55,
          path: char === ' ' ? [] : boxGlyph(i * 55),
        })),
        lines: [{ start: 0, end: text.length, width: text.length * 55 }],
        bounds: { x: 0, y: -70, width: text.length * 55, height: 70 },
        metrics: { ascent: 70, descent: 0, lineHeightPx: 70 },
      };
    },
  },
  imageSize: () => null,
} as unknown as BakeServices;

/** The default Word Cloud with config overrides, in a test-only font (own outline cache keys). */
export function makeLayer(patch: Partial<WordcloudConfig> = {}): ArtworkWordcloudLayer {
  const layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 1 });
  return {
    ...layer,
    wordcloud: { ...layer.wordcloud, font: { family: 'BoxTestFont' }, ...patch },
  };
}

export async function bakeLayer(target: ArtworkWordcloudLayer) {
  const context = createBakeContext(artworkLayerSet, services);
  const node = (await bakeWordcloudLayer(target, context)) as RenderGroupNode;
  const children = (node.children[0] as RenderGroupNode).children as RenderPathNode[];
  return { node, children };
}

export const fillColors = (nodes: RenderPathNode[]) =>
  nodes.map((n) => (n.fill && 'color' in n.fill ? n.fill.color : null));
