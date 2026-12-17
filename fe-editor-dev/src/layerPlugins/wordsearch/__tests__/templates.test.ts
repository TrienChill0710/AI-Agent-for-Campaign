import { describe, expect, it } from 'vitest';
import {
  applyWordsearchTemplate,
  fitWordsearchLayerToGrid,
} from '@makeit-pod/core/artwork/layers/wordsearch/commands';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import { LAYOUT_EMPTY_CELL } from '@makeit-pod/core/artwork/layers/wordsearch/engine/grid-from-layout';
import { WsTemplateId } from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';
import {
  findWordsearchTemplate,
  WORDSEARCH_TEMPLATES,
} from '@makeit-pod/core/artwork/layers/wordsearch/templates';
import { layerUI } from '@/components/artwork/editor/layerKinds';

const placement = { x: 10, y: 20, width: 400, height: 400 };
const board = {} as never;
const insert = layerUI.wordsearch.insert;
if (!insert) throw new Error('wordsearch must expose an Element insert');
const create = insert.create;

describe('wordsearch templates', () => {
  it('has the 10 Figma presets with unique ids and static thumbnails', () => {
    expect(WORDSEARCH_TEMPLATES).toHaveLength(10);
    expect(new Set(WORDSEARCH_TEMPLATES.map((t) => t.id)).size).toBe(10);
    expect(WORDSEARCH_TEMPLATES.map((t) => t.id).sort()).toEqual(
      Object.values(WsTemplateId).sort(),
    );
    for (const t of WORDSEARCH_TEMPLATES) {
      expect(t.thumb).toBe(`/artwork/wordsearch/templates/${t.id}.webp`);
    }
  });

  it.each(WORDSEARCH_TEMPLATES)('$id fits its grid and inserts with its preset config', (t) => {
    const base = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0 });
    expect(applyWordsearchTemplate(base, t.config).error).toBeUndefined();
    const layer = create(board, placement, t.id);
    const cfg = layer.wordsearch;
    expect(cfg.style).toBe(t.config.style ?? base.wordsearch.style);
    expect(cfg.shape).toBe(t.config.shape ?? base.wordsearch.shape);
    expect(cfg.highlight.style).toBe(t.config.highlight?.style);
    expect(cfg.highlight.color).toBe(t.config.highlight?.color);
    expect(cfg.grid?.placements).toHaveLength(cfg.words.length);
    // The inserted grid copies the template preview: size and word list.
    expect(cfg.words).toEqual(t.config.words);
    expect(cfg.columns).toBe(t.config.columns);
    expect(cfg.rows).toBe(t.config.rows);
    // Letters and word positions are the preview's, not a random layout.
    const letters = cfg.grid?.cells.map((cell) => cell ?? LAYOUT_EMPTY_CELL).join('');
    expect(letters).toBe(t.layout.join(''));
    expect(cfg.text.fontFamily).toBe(t.config.text?.fontFamily);
    // The frame fits the grid's aspect: the largest such box inside the insert box, centred.
    const aspect = cfg.columns / cfg.rows;
    expect(Math.abs(layer.width / layer.height - aspect)).toBeLessThan(0.01);
    expect(Math.max(layer.width, layer.height)).toBe(placement.width);
    expect(layer.xCoordinate).toBe(Math.round(placement.x + (placement.width - layer.width) / 2));
    expect(layer.yCoordinate).toBe(Math.round(placement.y + (placement.height - layer.height) / 2));
  });

  it('keeps a square insert box for a square grid', () => {
    const def = create(board, placement);
    expect(def).toMatchObject({ xCoordinate: 10, yCoordinate: 20, width: 400, height: 400 });
  });

  it('fits a non-square grid inside a non-square box', () => {
    const base = createDefaultArtworkWordsearchLayer({
      x: 0,
      y: 0,
      zCoordinate: 0,
      width: 300,
      height: 600,
    });
    const wide = { ...base, wordsearch: { ...base.wordsearch, columns: 12, rows: 8 } };
    expect(fitWordsearchLayerToGrid(wide)).toMatchObject({
      xCoordinate: 0,
      yCoordinate: 200,
      width: 300,
      height: 200,
    });
  });

  it('inserts the default layer for no or unknown template id', () => {
    const def = createDefaultArtworkWordsearchLayer({ x: 10, y: 20, zCoordinate: 0 });
    expect(findWordsearchTemplate('nope')).toBeUndefined();
    for (const id of [undefined, 'nope']) {
      const layer = create(board, placement, id);
      expect(layer.wordsearch.style).toBe(def.wordsearch.style);
      expect(layer.wordsearch.highlight).toEqual(def.wordsearch.highlight);
    }
  });

  it('creates a new layer each time (distinct ids)', () => {
    const a = create(board, placement, WsTemplateId.HALLOWEEN);
    const b = create(board, placement, WsTemplateId.HALLOWEEN);
    expect(a.id).not.toBe(b.id);
  });
});
