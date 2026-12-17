import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import WordsearchBuyerPreviewPanel from '../ui/panel/WordsearchBuyerPreviewPanel';

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordsearchLayer,
  updateLayer: vi.fn(),
  stageLayers: [] as unknown[],
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: Object.assign(
    (selector: (s: unknown) => unknown) => selector({ layoutItems: [{ id: 'layout-1' }] }),
    { getState: () => ({ updateLayer: state.updateLayer }) },
  ),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement', () => ({
  useBuyerPreviewPlacement: () => ({ frameRef: { current: null }, onPointerDown: vi.fn() }),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers', () => ({
  resolvePreviewLayers: (_layout: unknown, layer: unknown) => [layer],
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage', () => ({
  default: ({ layers }: { layers: unknown[] }) => {
    state.stageLayers = layers;
    return null;
  },
}));

const input = () => screen.getByLabelText('Enter Words for Puzzle') as HTMLInputElement;
const type = (text: string, key = ' ') => {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.keyDown(input(), { key });
};
const flush = () => act(() => void vi.advanceTimersByTime(200));
const shown = () => state.stageLayers[0] as ArtworkWordsearchLayer;

beforeEach(() => {
  vi.useFakeTimers();
  state.layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0, id: 'ws1' });
  state.updateLayer.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('WordsearchBuyerPreviewPanel', () => {
  it('shows the input, placeholder and rules', () => {
    render(<WordsearchBuyerPreviewPanel />);
    expect(input().placeholder).toBe('e.g. Family');
    expect(screen.getByText('Separate names by typing space, enter or comma.')).toBeTruthy();
  });

  it('hides the input when personalize is off', () => {
    state.layer.wordsearch.personalize.enabled = false;
    render(<WordsearchBuyerPreviewPanel />);
    expect(screen.queryByLabelText('Enter Words for Puzzle')).toBeNull();
  });

  it('regenerates locally after a commit, never writing the layer', () => {
    render(<WordsearchBuyerPreviewPanel />);
    const before = shown().wordsearch.grid;
    type('Family');
    type('family');
    flush();
    expect(screen.getByLabelText('Remove Family')).toBeTruthy();
    expect(screen.getByLabelText('Remove family')).toBeTruthy();
    expect(shown().wordsearch.grid).not.toBe(before);
    expect(screen.queryByText(/Duplicate/)).toBeNull();
    expect(state.updateLayer).not.toHaveBeenCalled();
  });

  it('reports a duplicate, keeps the tags and the previous grid', () => {
    render(<WordsearchBuyerPreviewPanel />);
    type('love');
    flush();
    const good = shown().wordsearch.grid;
    type('love');
    flush();
    expect(screen.getByText('Duplicate words: love')).toBeTruthy();
    expect(screen.getAllByLabelText('Remove love')).toHaveLength(2);
    expect(shown().wordsearch.grid).toBe(good);
  });

  it('rejects a word over the length cap with a clear message', () => {
    render(<WordsearchBuyerPreviewPanel />);
    type('a'.repeat(21));
    flush();
    expect(screen.getByText('Each word can have up to 20 letters.')).toBeTruthy();
  });

  it('turning Personalize off shows the seller layer and drops the buyer words', () => {
    const { rerender } = render(<WordsearchBuyerPreviewPanel />);
    const seller = state.layer;
    type('Family');
    flush();
    expect(shown().wordsearch.words).toEqual(['Family']);
    const toggle = (enabled: boolean) => {
      state.layer = {
        ...state.layer,
        wordsearch: {
          ...state.layer.wordsearch,
          personalize: { ...state.layer.wordsearch.personalize, enabled },
        },
      };
      rerender(<WordsearchBuyerPreviewPanel />);
      flush();
    };
    toggle(false);
    expect(shown().wordsearch.grid).toBe(seller.wordsearch.grid);
    toggle(true);
    expect(screen.queryByLabelText('Remove Family')).toBeNull();
    expect(shown().wordsearch.grid).toBe(seller.wordsearch.grid);
  });

  it('moving the layer keeps the buyer grid and follows the new position', () => {
    const { rerender } = render(<WordsearchBuyerPreviewPanel />);
    type('Family');
    flush();
    const buyerGrid = shown().wordsearch.grid;
    state.layer = { ...state.layer, xCoordinate: 120 };
    rerender(<WordsearchBuyerPreviewPanel />);
    flush();
    expect(shown().xCoordinate).toBe(120);
    expect(shown().wordsearch.grid).toBe(buyerGrid);
  });

  it('removing every tag gives a random-letter grid', () => {
    render(<WordsearchBuyerPreviewPanel />);
    type('sun');
    flush();
    fireEvent.click(screen.getByLabelText('Remove sun'));
    flush();
    expect(shown().wordsearch.words).toEqual([]);
    expect(shown().wordsearch.grid).toBeTruthy();
  });
});
