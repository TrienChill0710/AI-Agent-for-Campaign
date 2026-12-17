import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { createWordcloudLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordcloud/create-wordcloud-layer-from-template';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import { layoutWordcloud } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import {
  MAX_MAIN_WORDS,
  MAX_OTHER_WORDS,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import {
  isLayoutCurrent,
  isSnapshotCurrent,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/resolve-layout';
import {
  createBoard,
  GRID,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/shape-mask-board';
import {
  type WcShape,
  WcTemplateId,
  WcTemplateShape,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import {
  isValidMainWord,
  isValidOtherWord,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/word-rules';
import { normalizeArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/normalize';
import { wordcloudLayerToApiConfig } from '@makeit-pod/core/artwork/layers/wordcloud/serialize';
import { findWordcloudTemplate } from '@makeit-pod/core/artwork/layers/wordcloud/find-wordcloud-template';
import { WORDCLOUD_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordcloud/templates';
import { wordcloudTemplateThumb } from '../ui/wordcloud-template-thumb';
import { bakeLayer } from './bake-fixtures';
import { boxOutlines } from './engine-fixtures';

const placement = { x: 10.4, y: 20.6, width: 400, height: 300 };
const insert = layerUI.wordcloud.insert;
if (!insert) throw new Error('wordcloud must expose an Element insert');

/** Share of the board inside the shape (0 = empty mask, 1 = full square). */
const freeShare = (shape: WcShape) => {
  const board = createBoard(shape);
  let free = 0;
  for (const cell of board) if (cell === 0) free++;
  return free / (GRID * GRID);
};

describe('wordcloud templates', () => {
  it('has the 10 Figma templates, ids unique and pinned', () => {
    expect(WORDCLOUD_TEMPLATES).toHaveLength(10);
    expect(WORDCLOUD_TEMPLATES.map((t) => t.id).sort()).toEqual(Object.values(WcTemplateId).sort());
    expect(Object.values(WcTemplateId)).toEqual([
      'keep-calm',
      'graphic-design',
      'graduation',
      'teddy',
      'globe',
      'rose',
      'letter-s',
      'art',
      'inspired',
      'peace',
    ]);
    expect(Object.values(WcTemplateShape)).toEqual([
      'circle',
      'head',
      'bear',
      'rose',
      'letter-s',
      'portrait',
      'globe',
      'graphic-design',
      'art',
    ]);
  });

  it.each(WORDCLOUD_TEMPLATES)('$id has its Figma tile image in public/', ({ id }) => {
    expect(existsSync(join(process.cwd(), 'public', wordcloudTemplateThumb(id)))).toBe(true);
  });

  it.each(WORDCLOUD_TEMPLATES)('$id holds only words the panel accepts', ({ config }) => {
    expect(config.mainWords.length).toBeGreaterThan(0);
    expect(config.mainWords.length).toBeLessThanOrEqual(MAX_MAIN_WORDS);
    for (const word of config.mainWords) expect(isValidMainWord(word)).toBe(true);
    expect(config.words.length).toBeLessThanOrEqual(MAX_OTHER_WORDS);
    // Case duplicates would be merged on load, moving every preset index after them.
    expect(new Set(config.words.map((w) => w.toLowerCase())).size).toBe(config.words.length);
    for (const word of config.words) expect(isValidOtherWord(word)).toBe(true);
  });

  it.each(WORDCLOUD_TEMPLATES)('$id inserts with its config and survives save/load', (t) => {
    const layer = insert.create({} as never, placement, t.id);
    expect(layer.wordcloud).toMatchObject(t.config);
    expect(layer).toMatchObject({ xCoordinate: 10, yCoordinate: 21, width: 400, height: 300 });
    expect(layer.rotation).toBe(t.rotation ?? 0);
    const loaded = normalizeArtworkWordcloudLayer({
      type: 'WORD_CLOUD',
      xCoordinate: 0,
      yCoordinate: 0,
      width: 400,
      height: 300,
      config: wordcloudLayerToApiConfig(layer),
    } as never);
    expect(loaded.wordcloud).toEqual(layer.wordcloud);
  });

  it.each(Object.values(WcTemplateShape))('template shape %s is a real mask', (shape) => {
    const share = freeShare(shape);
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.95);
  });

  it.each(
    WORDCLOUD_TEMPLATES,
  )('$id repeats its main words only at the end of the other words (smallest sizes)', ({
    config,
  }) => {
    // Other words are sized by order: a main word listed first would draw nearly as big as
    // the main word itself, twice, unlike the tile.
    const mains = new Set(config.mainWords.map((w) => w.toLowerCase()));
    const isMain = config.words.map((w) => mains.has(w.toLowerCase()));
    const firstRepeat = isMain.indexOf(true);
    if (firstRepeat >= 0) expect(isMain.slice(firstRepeat).every(Boolean)).toBe(true);
  });

  it('an inserted layer shares no array with the template', () => {
    const [template] = WORDCLOUD_TEMPLATES;
    const { wordcloud } = createWordcloudLayerFromTemplate(placement, template.id);
    expect(wordcloud.mainWords).toEqual(template.config.mainWords);
    expect(wordcloud.mainWords).not.toBe(template.config.mainWords);
    expect(wordcloud.words).not.toBe(template.config.words);
    expect(wordcloud.otherColor.mixColors).not.toBe(template.config.otherColor?.mixColors);
  });

  it('Graphic design inserts tilted like its tile; the others upright', () => {
    const tilted = WORDCLOUD_TEMPLATES.filter((t) => t.rotation);
    expect(tilted.map((t) => t.id)).toEqual([WcTemplateId.GRAPHIC_DESIGN]);
    expect(createWordcloudLayerFromTemplate(placement, WcTemplateId.GRAPHIC_DESIGN).rotation).toBe(
      -20,
    );
  });

  it('the bear keeps its ear and face holes empty (wound the other way)', () => {
    const board = createBoard(WcTemplateShape.BEAR);
    const taken = (u: number, v: number) =>
      board[Math.floor(v * GRID) * GRID + Math.floor(u * GRID)];
    expect(taken(0.25, 0.16)).toBe(1);
    expect(taken(0.5, 0.47)).toBe(1);
    expect(taken(0.5, 0.6)).toBe(0);
  });

  it.each(WORDCLOUD_TEMPLATES)('$id lays out with the main word placed', ({ config }) => {
    const base = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0 }).wordcloud;
    const { layout } = layoutWordcloud({ ...base, ...config }, boxOutlines, 'hash');
    expect(layout.placements.some(([index]) => index === 0)).toBe(true);
    expect(layout.placements.length).toBeGreaterThan(10);
  });

  it('an unknown or missing template id inserts the default layer', () => {
    const def = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0 }).wordcloud;
    expect(findWordcloudTemplate('nope')).toBeUndefined();
    expect(createWordcloudLayerFromTemplate(placement, 'nope').wordcloud).toEqual(def);
    expect(insert.create({} as never, placement).wordcloud).toEqual(def);
  });
});

describe('template presets: the tile composition (user 2026-12-07)', () => {
  it.each(WORDCLOUD_TEMPLATES)('$id inserts its preset as the current snapshot', (t) => {
    const layer = createWordcloudLayerFromTemplate(placement, t.id);
    const { layout } = layer.wordcloud;
    expect(t.preset).toBeDefined();
    expect(layout?.placements).toEqual(t.preset?.placements);
    // The layer owns its copy: editing it never reaches the template constant.
    expect(layout?.placements).not.toBe(t.preset?.placements);
    expect(isLayoutCurrent(layer.wordcloud)).toBe(true);
    if (t.preset?.paint) {
      expect(isSnapshotCurrent(layer.wordcloud)).toBe(true);
      expect(layout?.paint?.words).toHaveLength(layout?.placements.length ?? -1);
    }
  });

  it('an edit to the layout inputs leaves the preset behind: the engine lays out again', () => {
    const layer = createWordcloudLayerFromTemplate(placement, WcTemplateId.ART);
    expect(isLayoutCurrent({ ...layer.wordcloud, words: ['Other'] })).toBe(false);
  });

  it.each(
    WORDCLOUD_TEMPLATES,
  )('$id preset was made for these inputs: a template edit needs a new preset', (t) => {
    const { wordcloud } = createWordcloudLayerFromTemplate(placement, t.id);
    // Fails when the template config changed after its preset was generated.
    expect(layoutInputsHash(wordcloud)).toBe(t.preset?.inputsHash);
  });

  it.each(
    WORDCLOUD_TEMPLATES,
  )('$id: Generate (a new seed) lays the words out anew, main words included', (t) => {
    const { wordcloud } = createWordcloudLayerFromTemplate(placement, t.id);
    const next = { ...wordcloud, seed: wordcloud.seed + 1 };
    expect(isLayoutCurrent(next)).toBe(false);
    const a = layoutWordcloud(next, boxOutlines, 'h').layout.placements;
    const b = layoutWordcloud({ ...next, seed: next.seed + 1 }, boxOutlines, 'h').layout.placements;
    const mains = (p: typeof a) =>
      p.filter(([i]) => i < wordcloud.mainWords.length).map(([, , , x, y]) => [x, y]);
    expect(mains(a)).not.toEqual(mains(b));
  });
});
describe('template presets with a shape fill (Teddy, browser 2026-12-07)', () => {
  it('freeze the shape outline: the backdrop is the bear, never the whole square', async () => {
    const layer = createWordcloudLayerFromTemplate(placement, WcTemplateId.TEDDY);
    expect(layer.wordcloud.shapeFill).toBeTruthy();
    expect(layer.wordcloud.layout?.paint?.fill?.startsWith('M ')).toBe(true);
    const [backdrop] = (await bakeLayer(layer)).children;
    // A square backdrop is one rect (5 commands); the bear outline has hundreds of points.
    expect(backdrop.d.length).toBeGreaterThan(50);
  });

  it('a paint frozen without an outline still draws the shape, not a square', async () => {
    const layer = createWordcloudLayerFromTemplate(placement, WcTemplateId.TEDDY);
    const { layout } = layer.wordcloud;
    const paint = { ...layout?.paint, fill: undefined };
    const [backdrop] = (
      await bakeLayer({
        ...layer,
        wordcloud: { ...layer.wordcloud, layout: { ...layout, paint } as never },
      })
    ).children;
    expect(backdrop.d.length).toBeGreaterThan(50);
  });
});
