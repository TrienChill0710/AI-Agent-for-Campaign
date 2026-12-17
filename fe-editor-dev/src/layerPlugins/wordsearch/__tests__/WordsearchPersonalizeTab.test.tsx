import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import WordsearchPersonalizeTab from '../ui/panel/WordsearchPersonalizeTab';

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordsearchLayer,
  updateLayer: vi.fn(),
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => ({ updateLayer: state.updateLayer }) },
}));

const applied = (): ArtworkWordsearchLayer =>
  state.updateLayer.mock.calls[0][2](state.layer) as ArtworkWordsearchLayer;

beforeEach(() => {
  state.layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0, id: 'ws1' });
  state.updateLayer.mockClear();
});

describe('WordsearchPersonalizeTab', () => {
  it('is on by default and a toggle writes personalize.enabled in one command', () => {
    render(<WordsearchPersonalizeTab />);
    expect(screen.getByText('Buyers can enter the words they want')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Personalize text'));
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    expect(applied().wordsearch.personalize.enabled).toBe(false);
    expect(applied().wordsearch.grid).toEqual(state.layer.wordsearch.grid);
  });

  it('off keeps the toggle visible (OFF) plus the empty state, both turn it back on', () => {
    state.layer.wordsearch.personalize.enabled = false;
    render(<WordsearchPersonalizeTab />);
    const toggle = screen.getByLabelText('Personalize text') as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    expect(screen.getByText("Buyers can't customize their word search")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Personalize word search' }));
    expect(applied().wordsearch.personalize.enabled).toBe(true);
    state.updateLayer.mockClear();
    fireEvent.click(toggle);
    expect(applied().wordsearch.personalize.enabled).toBe(true);
  });
});
