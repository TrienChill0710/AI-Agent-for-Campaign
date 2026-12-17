import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';

const updateTextContent = vi.fn();
const commitCanvas = vi.fn();
const updateTextWarp = vi.fn();

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({ updateTextContent, commitCanvas, updateTextWarp }),
  },
  isArtworkTextLayer: (l: { type?: string }) => l?.type === 'text',
}));

vi.mock('@/lib/artwork/warpText/distort/distortTextarea', () => ({
  fitDistortTextareaHeight: () => 40,
}));

vi.mock('@/components/artwork/editor/layers/text/artworkTextEditHelpers', () => ({
  autosizePlainText: vi.fn(),
  findEditingTextLayer: vi.fn(),
  findEditingTextLayerInLayouts: vi.fn(),
  getTextEditChangeHandler: () => vi.fn(),
  isArchWarp: (layer: { warp: { type: string; payload?: { preset?: string } } }) =>
    layer.warp.type === 'distort' ||
    (layer.warp.type === 'wave' &&
      ['arch', 'flag', 'rise', 'wave'].includes(layer.warp.payload?.preset ?? '')),
}));

const getScaleTextEditMetrics = vi.fn(async () => ({
  fontSize: 12,
  lineHeightPx: 12,
  letterSpacingAdjustPx: 0,
  wrapped: false,
}));
const caretIndexFromPoint = vi.fn<() => number | null>(() => null);

vi.mock('@/lib/artwork/textEngine/layout/scaleTextEffectiveFontSize', () => ({
  getScaleTextEditMetrics,
  getScaleTextEffectiveFontSize: () => 12,
}));

vi.mock('@/lib/artwork/textEngine/utils/caretIndexFromPoint', () => ({
  caretIndexFromPoint,
}));

vi.mock('@/hooks/artwork/editor/useDistortEditSize', () => ({
  useDistortEditSize: () => ({
    distortEditSize: null,
    setDistortEditSize: vi.fn(),
  }),
}));

const { useArtworkTextEditing } = await import('@/hooks/artwork/editor/useArtworkTextEditing');
const { findEditingTextLayerInLayouts } = vi.mocked(
  await import('@/components/artwork/editor/layers/text/artworkTextEditHelpers'),
);

function makeBoard(layers: ArtworkTextLayer[]): ArtworkLayoutItem {
  return {
    id: 'board-1',
    name: 'board-1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: {} as never,
    layers,
  };
}

function wrapLayer(id: string, mode: 'normal' | 'transform' = 'normal'): ArtworkTextLayer {
  return {
    id,
    type: 'text',
    width: 300,
    height: 80,
    content: { text: 'hello' },
    font: { family: 'Inter', weight: 600, size: 30 },
    layout: {
      mode: 'fit-width-box',
      lineHeight: 12,
      letterSpacing: 12,
      align: 'center',
      minSize: 12,
      maxSize: 12,
    },
    warp: { type: 'wrap', payload: { mode, preset: 'bow-tie', curve: 100, uploadedShape: null } },
  } as unknown as ArtworkTextLayer;
}

function plainLayer(
  id: string,
  content: Partial<ArtworkTextLayer['content']> = {},
  mode: 'fit-width-box' | 'scale-text' = 'fit-width-box',
): ArtworkTextLayer {
  return {
    id,
    type: 'text',
    width: 300,
    height: 80,
    xCoordinate: 0,
    yCoordinate: 0,
    content: { text: 'hello', ...content },
    font: { family: 'Inter', weight: 600, size: 30 },
    layout: {
      mode,
      lineHeight: 12,
      letterSpacing: 0,
      align: 'start',
      minSize: 12,
      maxSize: 40,
      verticalAlign: 'top',
    },
    warp: { type: 'none', payload: null },
  } as unknown as ArtworkTextLayer;
}

const noopRef = { current: false } as never;
const noopPos = { current: { x: 0, y: 0 } } as never;

const exitTransform = vi.fn();
const exitWaveTransform = vi.fn();
const exitWrapTransform = vi.fn();

beforeEach(() => {
  updateTextContent.mockClear();
  commitCanvas.mockClear();
  updateTextWarp.mockClear();
  exitTransform.mockClear();
  exitWaveTransform.mockClear();
  exitWrapTransform.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useArtworkTextEditing — wrap branch (US-07D)', () => {
  describe('handleTextareaChange (AC9)', () => {
    it('treats a wrap layer like distort/wave: sets distortEditSize, no updateTextContent', () => {
      const layer = wrapLayer('l1');
      const board = makeBoard([layer]);
      const { result } = renderHook(() =>
        useArtworkTextEditing({
          board,
          allLayouts: [board],
          primarySelectedLayerId: 'l1',
          suppressNextBoardClickRef: noopRef,
          lastMousePos: noopPos,
          onExitTransformBeforeEdit: exitTransform,
          onExitWaveTransformBeforeEdit: exitWaveTransform,
          onExitWrapTransformBeforeEdit: exitWrapTransform,
        }),
      );

      const handler = result.current.handleTextareaChange(layer);
      const event = { target: { value: 'new text', selectionStart: 0 } } as never;
      act(() => handler(event));

      // Wrap (like distort/wave) does NOT call updateTextContent on every keystroke —
      // it stores the live size instead and commits on blur/esc.
      expect(updateTextContent).not.toHaveBeenCalled();
    });
  });

  describe('handleLayerEditStart (EC-07)', () => {
    it('calls all three exit handlers before entering Typing Mode', () => {
      const layer = wrapLayer('l1', 'transform');
      const board = makeBoard([layer]);
      const { result } = renderHook(() =>
        useArtworkTextEditing({
          board,
          allLayouts: [board],
          primarySelectedLayerId: 'l1',
          suppressNextBoardClickRef: noopRef,
          lastMousePos: noopPos,
          onExitTransformBeforeEdit: exitTransform,
          onExitWaveTransformBeforeEdit: exitWaveTransform,
          onExitWrapTransformBeforeEdit: exitWrapTransform,
        }),
      );

      act(() => result.current.handleLayerEditStart('l1'));

      // Double-click in Edit Mode → exit all transform modes (defensive — only the
      // active one will actually do anything).
      expect(exitTransform).toHaveBeenCalledWith('l1');
      expect(exitWaveTransform).toHaveBeenCalledWith('l1');
      expect(exitWrapTransform).toHaveBeenCalledWith('l1');
    });

    it('sets editingTextLayerId to start Typing Mode', () => {
      const layer = wrapLayer('l1');
      const board = makeBoard([layer]);
      const { result } = renderHook(() =>
        useArtworkTextEditing({
          board,
          allLayouts: [board],
          primarySelectedLayerId: 'l1',
          suppressNextBoardClickRef: noopRef,
          lastMousePos: noopPos,
          onExitTransformBeforeEdit: exitTransform,
          onExitWaveTransformBeforeEdit: exitWaveTransform,
          onExitWrapTransformBeforeEdit: exitWrapTransform,
        }),
      );

      act(() => result.current.handleLayerEditStart('l1'));
      expect(result.current.editingTextLayerId).toBe('l1');
    });
  });
});

describe('useArtworkTextEditing — prefix/suffix (dev-212)', () => {
  function renderEditing(board: ArtworkLayoutItem, selectedId: string) {
    return renderHook(() =>
      useArtworkTextEditing({
        board,
        allLayouts: [board],
        primarySelectedLayerId: selectedId,
        suppressNextBoardClickRef: noopRef,
        lastMousePos: noopPos,
        onExitTransformBeforeEdit: exitTransform,
        onExitWaveTransformBeforeEdit: exitWaveTransform,
        onExitWrapTransformBeforeEdit: exitWrapTransform,
      }),
    );
  }

  function startEditWithCaret(layer: ArtworkTextLayer, hitIndex: number | null) {
    const board = makeBoard([layer]);
    findEditingTextLayerInLayouts.mockReturnValue({ layer, layout: board });
    caretIndexFromPoint.mockReturnValue(hitIndex);
    const { result } = renderEditing(board, layer.id);
    const textarea = document.createElement('textarea');
    textarea.value = layer.content.text;
    document.body.appendChild(textarea);
    (result.current.textareaRef as { current: HTMLTextAreaElement | null }).current = textarea;
    act(() => result.current.handleLayerEditStart(layer.id));
    return { result, textarea };
  }

  afterEach(() => {
    findEditingTextLayerInLayouts.mockReset();
    caretIndexFromPoint.mockReset();
    document.body.innerHTML = '';
  });

  describe('scale-text metrics', () => {
    it('measures the textarea metrics with the affixes applied', async () => {
      const layer = plainLayer(
        'l1',
        { prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' },
        'scale-text',
      );
      const board = makeBoard([layer]);
      const { result } = renderEditing(board, 'l1');

      const handler = result.current.handleTextareaChange(layer);
      const event = { target: { value: 'new', selectionStart: 3, selectionEnd: 3 } } as never;
      await act(async () => handler(event));

      expect(updateTextContent).toHaveBeenCalledWith('board-1', 'l1', { text: 'new' });
      expect(getScaleTextEditMetrics).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.objectContaining({ text: 'Mr. new!' }) }),
      );
    });

    it('measures the raw text when the affixes are disabled', async () => {
      const layer = plainLayer(
        'l1',
        { prefixSuffixEnabled: false, prefix: 'Mr. ', suffix: '!' },
        'scale-text',
      );
      const board = makeBoard([layer]);
      const { result } = renderEditing(board, 'l1');

      const handler = result.current.handleTextareaChange(layer);
      const event = { target: { value: 'new', selectionStart: 3, selectionEnd: 3 } } as never;
      await act(async () => handler(event));

      expect(getScaleTextEditMetrics).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.objectContaining({ text: 'new' }) }),
      );
    });
  });

  describe('caret placement on edit start', () => {
    it('hit-tests against the affixed text and maps a prefix hit to the text start', () => {
      const layer = plainLayer('l1', { prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' });
      const { result, textarea } = startEditWithCaret(layer, 1);

      expect(caretIndexFromPoint).toHaveBeenCalledWith(textarea, 0, 0, 'Mr. hello!');
      expect(result.current.caretIndex).toBe(0);
      expect(textarea.selectionStart).toBe(0);
    });

    it('shifts a hit inside the text by the prefix length', () => {
      const layer = plainLayer('l1', { prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' });
      const { result, textarea } = startEditWithCaret(layer, 6);

      expect(result.current.caretIndex).toBe(2);
      expect(textarea.selectionStart).toBe(2);
    });

    it('clamps a suffix hit to the text end', () => {
      const layer = plainLayer('l1', { prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' });
      const { result } = startEditWithCaret(layer, 10);

      expect(result.current.caretIndex).toBe(5);
    });

    it('falls back to the text end when the hit test finds nothing', () => {
      const layer = plainLayer('l1', { prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' });
      const { result } = startEditWithCaret(layer, null);

      expect(result.current.caretIndex).toBe(5);
    });

    it('measures the raw text when no affixes are active', () => {
      const layer = plainLayer('l1');
      const { result, textarea } = startEditWithCaret(layer, 3);

      expect(caretIndexFromPoint).toHaveBeenCalledWith(textarea, 0, 0, undefined);
      expect(result.current.caretIndex).toBe(3);
    });
  });
});
