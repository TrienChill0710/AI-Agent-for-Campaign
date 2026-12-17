import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import WordsearchDesignTab from '../ui/panel/WordsearchDesignTab';

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordsearchLayer,
  updateLayer: vi.fn(),
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/hooks/artwork/editor/useSelectedArtworkTransformLayer', () => ({
  useSelectedArtworkTransformLayer: () => ({
    selectedLayoutId: null,
    selectedTransformLayer: null,
  }),
}));
vi.mock('@/components/artwork/editor/panels/text/FontFamilyPicker', () => ({
  default: () => null,
}));
vi.mock('@/components/artwork/editor/panels/text/colorPicker/TextColorPickerPanel', () => ({
  default: () => null,
}));
vi.mock('@/components/artwork/editor/panels/shared/LayerTransformSection', () => ({
  default: () => null,
}));
vi.mock('@/components/artwork/editor/panels/shared/AppearancesSection', () => ({
  default: () => null,
}));
vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? children : null,
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({ updateLayer: state.updateLayer, updateLayerBounds: vi.fn() }),
  },
}));

const applied = (): ArtworkWordsearchLayer =>
  state.updateLayer.mock.calls.at(-1)?.[2](state.layer) as ArtworkWordsearchLayer;

beforeEach(() => {
  state.layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0, id: 'ws1' });
  state.updateLayer.mockClear();
});

describe('WordsearchDesignTab', () => {
  it('renders the sections with the defaults', () => {
    render(<WordsearchDesignTab />);
    for (const title of [
      'Content',
      'Text style',
      'Grid',
      'Shape',
      'Style',
      'Background color',
      'Text color',
      'Highlight',
    ]) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole('button', { name: 'Grid size: 10 × 10' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Style style: Open' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Highlight style: Outline' })).toBeTruthy();
  });

  it('changes look in one command per action without touching the grid', () => {
    render(<WordsearchDesignTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Text align right' }));
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    const next = applied();
    expect(next.wordsearch.text.align).toBe('end');
    expect(next.wordsearch.grid).toEqual(state.layer.wordsearch.grid);
  });

  it('a failed shape change shows its error on that layer only', () => {
    // 16 distinct letters fill a 4 x 4 square: a heart has fewer cells, so it cannot fit.
    const base = state.layer;
    state.layer = {
      ...base,
      wordsearch: {
        ...base.wordsearch,
        columns: 4,
        rows: 4,
        words: ['ABCD', 'EFGH', 'IJKL', 'MNOP'],
      },
    };
    const { rerender } = render(<WordsearchDesignTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Shape style: Square' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Heart' })[0]);
    expect(state.updateLayer).not.toHaveBeenCalled();
    expect(screen.getByText(/Could not fit these words/)).toBeTruthy();

    state.layer = { ...state.layer, wordsearch: { ...state.layer.wordsearch, words: ['AB'] } };
    rerender(<WordsearchDesignTab />);
    expect(screen.queryByText(/Could not fit these words/)).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Heart' })[0]);
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    state.updateLayer.mockClear();
    state.layer = {
      ...base,
      wordsearch: {
        ...base.wordsearch,
        columns: 4,
        rows: 4,
        words: ['ABCD', 'EFGH', 'IJKL', 'MNOP'],
      },
    };
    rerender(<WordsearchDesignTab />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Heart' })[0]);
    expect(screen.getByText(/Could not fit these words/)).toBeTruthy();
    state.layer = { ...base, id: 'ws2' };
    rerender(<WordsearchDesignTab />);
    expect(screen.queryByText(/Could not fit these words/)).toBeNull();
  });

  it('switching highlight to Mix keeps the grid seed', () => {
    render(<WordsearchDesignTab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Mix color' }));
    const next = applied();
    expect(next.wordsearch.highlight.colorMode).toBe('mix');
    expect(next.wordsearch.grid?.seed).toBe(state.layer.wordsearch.grid?.seed);
  });
});
