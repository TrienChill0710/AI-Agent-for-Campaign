import { TEXT_SELECTION_HANDLE_MARGIN } from '@/constants/artworkEditor.constants';
import {
  PLAIN_TEXT_PRESET,
  planTextInsertion,
  type TextInsertionInput,
  type TextInsertionPlan,
} from '@makeit-pod/core/artwork/insertion/textInsertion';
import {
  DEFAULT_ARTWORK_TEXT,
  DEFAULT_ARTWORK_TEXT_FONT_FAMILY,
  DEFAULT_ARTWORK_TEXT_FONT_WEIGHT,
  DEFAULT_ARTWORK_TEXT_LETTER_SPACING,
  DEFAULT_ARTWORK_TEXT_LINE_HEIGHT,
} from '@makeit-pod/core/artwork/layers/text/defaults';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';
import { defaultCircleTextPayload } from '@/lib/artwork/warpText/circle/circleTextDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

/** Font size the default text is measured at; layout is linear, so any size works. */
const MEASURE_FONT_SIZE = 100;

/** Width of the default text per px of font size, once `measureDefaultText` has run. */
let defaultTextWidthPerPx: number | null = null;
let defaultTextInkPerPx: { width: number; height: number } | null = null;
let measuring: Promise<void> | null = null;

/**
 * Measures the default text in its default font, once. Core sizes a new plain text box from
 * a fixed 143 × 12 guess, much wider than the words, so `insertTextLayer` narrows the box to
 * this measure (#632). Insertion is synchronous: run this when the editor opens. Until it
 * resolves, plain text keeps core's box; a failed measure is tried again on the next call.
 */
export function measureDefaultText(): Promise<void> {
  measuring ??= layoutDefaultText().catch((error: unknown) => {
    measuring = null;
    throw error;
  });
  return measuring;
}

export function getDefaultTextWidthPerPx(): number | null {
  return defaultTextWidthPerPx;
}

export function getDefaultTextInkPerPx(): { width: number; height: number } | null {
  return defaultTextInkPerPx;
}

/** Forgets the measure, so the next insert uses core's box until it is measured again. */
export function resetDefaultTextMeasure(): void {
  defaultTextWidthPerPx = null;
  defaultTextInkPerPx = null;
  measuring = null;
}

export function inkBox(glyphs: { path: { type: string; x?: number; y?: number }[] }[]) {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const glyph of glyphs) {
    for (const cmd of glyph.path) {
      if (cmd.x === undefined || cmd.y === undefined) continue;
      minX = Math.min(minX, cmd.x);
      maxX = Math.max(maxX, cmd.x);
      minY = Math.min(minY, cmd.y);
      maxY = Math.max(maxY, cmd.y);
    }
  }
  return Number.isFinite(minX) ? { width: maxX - minX, height: maxY - minY } : null;
}

async function layoutDefaultText(): Promise<void> {
  const layout = await fontEngine.layoutText({
    font: { family: DEFAULT_ARTWORK_TEXT_FONT_FAMILY, weight: DEFAULT_ARTWORK_TEXT_FONT_WEIGHT },
    fontSize: MEASURE_FONT_SIZE,
    text: DEFAULT_ARTWORK_TEXT,
    letterSpacing: DEFAULT_ARTWORK_TEXT_LETTER_SPACING,
    lineHeight: DEFAULT_ARTWORK_TEXT_LINE_HEIGHT,
    mode: 'fix-box',
    align: 'start',
  });
  const width = Math.max(0, ...layout.lines.map((line) => line.advanceWidth ?? line.width));
  if (width > 0) defaultTextWidthPerPx = width / MEASURE_FONT_SIZE;
  const ink = inkBox(layout.glyphs);
  if (ink && ink.width > 0 && ink.height > 0) {
    defaultTextInkPerPx = {
      width: ink.width / MEASURE_FONT_SIZE,
      height: ink.height / MEASURE_FONT_SIZE,
    };
  }
}

/**
 * Narrows a plain text plan's box to the text (`widthPerPx` × its font size), keeping the
 * box's centre. Warped text, a plan without a box, or a measure that would widen the box
 * come back unchanged.
 */
export function fitPlainTextPlan(plan: TextInsertionPlan, widthPerPx: number): TextInsertionPlan {
  if (plan.warp || !plan.fit || !(widthPerPx > 0)) return plan;
  const { bounds, fontSize } = plan.fit;
  const width = Math.ceil(fontSize * widthPerPx);
  if (width >= bounds.width) return plan;
  return {
    ...plan,
    x: plan.x + Math.round((bounds.width - width) / 2),
    fit: { ...plan.fit, bounds: { ...bounds, width } },
  };
}

const CIRCLE_BOARD_RATIO = 0.68;
const CIRCLE_FONT_RATIO = 24 / 340;
const CIRCLE_FONT_WEIGHT = 600;

export function defaultCircleDiameter(board: { width: number; height: number }): number {
  return Math.round(Math.min(board.width, board.height) * CIRCLE_BOARD_RATIO);
}

export function fitCircleTextPlan(
  plan: TextInsertionPlan,
  board: { width: number; height: number },
): TextInsertionPlan {
  if (plan.warp?.type !== 'circle' || !plan.fit) return plan;
  const { bounds } = plan.fit;
  const diameter = defaultCircleDiameter(board);
  const radius = diameter / 2;
  return {
    ...plan,
    x: plan.x + Math.round((bounds.width - diameter) / 2),
    y: plan.y + Math.round((bounds.height - diameter) / 2),
    warp: { type: 'circle', payload: defaultCircleTextPayload(radius, radius) },
    fit: {
      ...plan.fit,
      fontSize: Math.max(1, Math.round(diameter * CIRCLE_FONT_RATIO)),
      bounds: { ...bounds, width: diameter, height: diameter },
    },
  };
}

export function insertTextLayer(input: Omit<TextInsertionInput, 'handleMargin'>): string | null {
  const planned = planTextInsertion({ ...input, handleMargin: TEXT_SELECTION_HANDLE_MARGIN });
  const plan =
    input.preset === PLAIN_TEXT_PRESET && defaultTextWidthPerPx !== null
      ? fitPlainTextPlan(planned, defaultTextWidthPerPx)
      : fitCircleTextPlan(planned, input.board);
  const boardId = input.board.id;

  const store = useArtworkEditorStore.getState();
  const layerId = store.addTextLayer(
    boardId,
    plan.x,
    plan.y,
    plan.warp ? { warp: plan.warp } : undefined,
  );
  if (!layerId) return null;

  if (plan.fit) {
    store.updateTextFont(boardId, layerId, {
      size: plan.fit.fontSize,
      ...(plan.warp?.type === 'circle' ? { weight: CIRCLE_FONT_WEIGHT } : {}),
    });
    store.updateTextLayout(boardId, layerId, { mode: plan.fit.mode });
    store.updateTextBounds(boardId, layerId, plan.fit.bounds);
  }
  store.commitCanvas();
  return layerId;
}
