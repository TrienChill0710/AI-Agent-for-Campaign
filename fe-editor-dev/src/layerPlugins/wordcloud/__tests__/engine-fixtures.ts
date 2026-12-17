import { DEFAULT_WORDCLOUD_CONFIG } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import type {
  LayoutInput,
  OutlineRings,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import { expect } from 'vitest';
import { BASE_SIZE } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import {
  type Pt,
  rasterSprite,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/scanline-raster';
import {
  CELL,
  createBoard,
  fits,
  occupy,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/shape-mask-board';
import { cosSin } from '@makeit-pod/core/artwork/layers/wordcloud/engine/trig';
import type { WcLayout } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { WcShape } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';

/** Axis-aligned rectangle ring centred on the origin. */
export const rect = (w: number, h: number): Pt[] => [
  [-w / 2, -h / 2],
  [w / 2, -h / 2],
  [w / 2, h / 2],
  [-w / 2, h / 2],
];

/** A word as one box, 55 px per character by 70 px at BASE_SIZE (no font engine needed). */
export const boxOutlines: OutlineRings = (text) => [rect(text.length * 55, 70)];

export const words = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String.fromCharCode(65 + (i % 26))}${i}`);

/** A placed word's core cells (no padding), from the box outlines. */
export function placedCore([index, size, angle]: readonly number[], texts: readonly string[]) {
  const [cos, sin] = cosSin(angle);
  const k = size / BASE_SIZE / CELL;
  const rings = (boxOutlines(texts[index]) ?? []).map((ring) =>
    ring.map(([px, py]): Pt => [(px * cos - py * sin) * k, (px * sin + py * cos) * k]),
  );
  return rasterSprite(rings, 0).core;
}

/** Re-places every word on a fresh board: overlap or leaving the shape fails `fits`. */
export function assertNoOverlap(layout: WcLayout, texts: string[], shape: WcShape) {
  const board = createBoard(shape);
  for (const p of layout.placements) {
    const core = placedCore(p, texts);
    const gx = Math.round(p[3] / CELL);
    const gy = Math.round(p[4] / CELL);
    expect(fits(board, core, gx, gy)).toBe(true);
    occupy(board, core, gx, gy);
  }
}

export const input = (patch: Partial<LayoutInput> = {}): LayoutInput => ({
  ...DEFAULT_WORDCLOUD_CONFIG,
  ...patch,
});
