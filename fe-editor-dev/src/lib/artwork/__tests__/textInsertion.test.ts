import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PLAIN_TEXT_PRESET,
  planTextInsertion,
  type TextInsertionPlan,
} from '@makeit-pod/core/artwork/insertion/textInsertion';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { TEXT_SELECTION_HANDLE_MARGIN } from '@/constants/artworkEditor.constants';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  fitPlainTextPlan,
  insertTextLayer,
  measureDefaultText,
  resetDefaultTextMeasure,
} from '@/lib/artwork/textInsertion';

/** "Default text" measured 6 px wide per px of font size (core's box guesses ~11.9). */
const WIDTH_PER_PX = 6;

const layoutText = vi.hoisted(() => vi.fn());
vi.mock('@/lib/artwork/textEngine/fonts/fontEngine', () => ({ fontEngine: { layoutText } }));

const board = { id: '5', width: 2000, height: 2000 };
const input = {
  board,
  viewport: { width: 1200, height: 800 },
  camera: { zoom: 0.25 },
  preset: PLAIN_TEXT_PRESET,
};

const store = () => useArtworkEditorStore.getState();
const textLayers = () =>
  (store().layoutItems[0].layers ?? []).filter(
    (layer): layer is ArtworkTextLayer => layer.type === 'TEXT',
  );

beforeEach(() => {
  resetDefaultTextMeasure();
  layoutText.mockReset();
  layoutText.mockImplementation(async ({ fontSize }: { fontSize: number }) => ({
    glyphs: [],
    lines: [{ start: 0, end: 12, width: fontSize * WIDTH_PER_PX }],
    bounds: { x: 0, y: 0, width: fontSize * WIDTH_PER_PX, height: fontSize },
    metrics: { ascent: fontSize, descent: 0, lineHeightPx: fontSize },
  }));
  store().hydrate({
    layoutItems: [
      {
        id: board.id,
        name: 'Layout',
        xCoordinate: 0,
        yCoordinate: 0,
        width: board.width,
        height: board.height,
        zCoordinate: 1,
        hidden: false,
        locked: false,
        background: { ...DEFAULT_LAYOUT_BACKGROUND },
        layers: [],
      },
    ],
  } as never);
});

describe('insertTextLayer (#632 plain text box hugs its text)', () => {
  it("keeps core's box until the default text is measured", () => {
    const plan = planTextInsertion({ ...input, handleMargin: TEXT_SELECTION_HANDLE_MARGIN });

    insertTextLayer(input);

    const [layer] = textLayers();
    expect(layer.width).toBe(plan.fit?.bounds.width);
    expect(layer.xCoordinate).toBe(plan.x);
  });

  it('only narrows the plain text preset, whose text is the one measured', async () => {
    await measureDefaultText();
    const otherPreset = { ...PLAIN_TEXT_PRESET };
    const plan = planTextInsertion({
      ...input,
      preset: otherPreset,
      handleMargin: TEXT_SELECTION_HANDLE_MARGIN,
    });

    insertTextLayer({ ...input, preset: otherPreset });

    expect(textLayers()[0].width).toBe(plan.fit?.bounds.width);
  });

  it('inserts plain text with a box as wide as the default text', async () => {
    await measureDefaultText();
    const plan = planTextInsertion({ ...input, handleMargin: TEXT_SELECTION_HANDLE_MARGIN });
    const fontSize = plan.fit?.fontSize ?? 0;

    insertTextLayer(input);

    const [layer] = textLayers();
    expect(layer.font.size).toBe(fontSize);
    expect(layer.width).toBe(Math.ceil(fontSize * WIDTH_PER_PX));
    expect(layer.width).toBeLessThan(plan.fit?.bounds.width ?? 0);
  });

  it('keeps the box centred where the plan put it', async () => {
    await measureDefaultText();
    const plan = planTextInsertion({ ...input, handleMargin: TEXT_SELECTION_HANDLE_MARGIN });
    const plannedCentre = plan.x + (plan.fit?.bounds.width ?? 0) / 2;

    insertTextLayer(input);

    const [layer] = textLayers();
    expect(Math.abs(layer.xCoordinate + layer.width / 2 - plannedCentre)).toBeLessThanOrEqual(0.5);
    expect(layer.yCoordinate).toBe(plan.y);
  });

  it('measures the default text in the default font', async () => {
    await measureDefaultText();

    expect(layoutText).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Default text',
        font: { family: 'Inter', weight: 600 },
        letterSpacing: 0,
      }),
    );
  });
});

describe('measureDefaultText', () => {
  it('lays the text out once however often it is asked', async () => {
    await Promise.all([measureDefaultText(), measureDefaultText()]);
    await measureDefaultText();

    expect(layoutText).toHaveBeenCalledTimes(1);
  });

  it('measures again after a failed attempt', async () => {
    layoutText.mockRejectedValueOnce(new Error('font failed to load'));

    await expect(measureDefaultText()).rejects.toThrow('font failed to load');
    await measureDefaultText();

    expect(layoutText).toHaveBeenCalledTimes(2);
  });
});

describe('fitPlainTextPlan', () => {
  const plan: TextInsertionPlan = {
    x: 100,
    y: 50,
    fit: { fontSize: 20, mode: 'scale-text', bounds: { width: 240, height: 20, rotation: 0 } },
  };

  it('narrows the box to the text width and shifts x to keep the centre', () => {
    const fitted = fitPlainTextPlan(plan, WIDTH_PER_PX);

    expect(fitted.fit?.bounds.width).toBe(120); // 20 px font × 6
    expect(fitted.x).toBe(160); // 100 + (240 − 120) / 2
    expect(fitted.fit?.bounds.height).toBe(20);
  });

  it('never widens the planned box', () => {
    expect(fitPlainTextPlan(plan, 30)).toBe(plan);
  });

  it('leaves warped text alone', () => {
    const warped = { ...plan, warp: { type: 'circle' } } as TextInsertionPlan;
    expect(fitPlainTextPlan(warped, WIDTH_PER_PX)).toBe(warped);
  });

  it('leaves a plan without a fitted box alone', () => {
    const bare = { x: 1, y: 2 };
    expect(fitPlainTextPlan(bare, WIDTH_PER_PX)).toBe(bare);
  });

  it('ignores a measure that is not a positive number', () => {
    expect(fitPlainTextPlan(plan, 0)).toBe(plan);
    expect(fitPlainTextPlan(plan, Number.NaN)).toBe(plan);
  });
});
