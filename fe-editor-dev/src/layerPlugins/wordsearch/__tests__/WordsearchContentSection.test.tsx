import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type { ArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/schema';
import WordsearchContentSection from '../ui/panel/WordsearchContentSection';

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

const input = () => screen.getByLabelText('Add word') as HTMLInputElement;
const generate = () => fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
const applied = (): ArtworkWordsearchLayer =>
  state.updateLayer.mock.calls[0][2](state.layer) as ArtworkWordsearchLayer;
const render_ = () => render(<WordsearchContentSection config={state.layer.wordsearch} />);

beforeEach(() => {
  state.layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0, id: 'ws1' });
  state.updateLayer.mockClear();
});

describe('WordsearchContentSection', () => {
  it('ends a word on Space, Enter and comma, and splits a paste', () => {
    render_();
    for (const [text, key] of [
      ['sun', ' '],
      ['moon', 'Enter'],
      ['star', ','],
    ]) {
      fireEvent.change(input(), { target: { value: text } });
      fireEvent.keyDown(input(), { key });
    }
    fireEvent.paste(input(), { clipboardData: { getData: () => 'ab,cd ef' } });
    for (const w of ['sun', 'moon', 'star', 'ab', 'cd', 'ef']) {
      expect(screen.getByLabelText(`Remove ${w}`)).toBeTruthy();
    }
  });

  it('generates in one command with the pending draft word, keeping other settings', () => {
    render_();
    fireEvent.change(input(), { target: { value: 'sun' } });
    generate();
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    const next = applied();
    expect(next.wordsearch.words).toEqual(['LOVE', 'FAMILY', 'HOME', 'sun']);
    expect(next.wordsearch.style).toBe(state.layer.wordsearch.style);
    expect(next.wordsearch.grid?.seed).not.toBe(state.layer.wordsearch.grid?.seed);
  });

  it('keeps the typed case (lowercase and mixed case allowed)', () => {
    render_();
    fireEvent.paste(input(), { clipboardData: { getData: () => 'Sophia james' } });
    fireEvent.change(input(), { target: { value: 'love' } });
    generate();
    expect(applied().wordsearch.words).toEqual([
      'LOVE',
      'FAMILY',
      'HOME',
      'Sophia',
      'james',
      'love',
    ]);
  });

  it('allows zero words (random letters, nothing to highlight)', () => {
    render_();
    for (const w of ['LOVE', 'FAMILY', 'HOME']) {
      fireEvent.click(screen.getByLabelText(`Remove ${w}`));
    }
    generate();
    const next = applied();
    expect(next.wordsearch.words).toEqual([]);
    expect(next.wordsearch.grid?.placements).toEqual([]);
  });

  it('keeps the old grid and lists the offending words on error', () => {
    render_();
    fireEvent.change(input(), { target: { value: 'LOVE' } });
    generate();
    expect(state.updateLayer).not.toHaveBeenCalled();
    expect(screen.getByText(/Duplicate words: LOVE/)).toBeTruthy();
  });

  it('keeps focus in the word input while Generate is pressed, so the click is not lost', async () => {
    render_();
    const user = userEvent.setup();
    await user.type(input(), 'sun');
    const button = screen.getByRole('button', { name: 'Generate' });
    // Pointer down only: a blur here would turn "sun" into a tag and move the button.
    await user.pointer({ keys: '[MouseLeft>]', target: button });
    expect(document.activeElement).toBe(input());
    expect(screen.queryByLabelText('Remove sun')).toBeNull();
    await user.pointer({ keys: '[/MouseLeft]', target: button });
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    expect(applied().wordsearch.words).toEqual(['LOVE', 'FAMILY', 'HOME', 'sun']);
  });

  it('keeps a Generate error when the field loses focus', () => {
    render_();
    fireEvent.change(input(), { target: { value: 'LOVE' } });
    generate();
    fireEvent.focus(input());
    fireEvent.blur(input());
    expect(screen.getByText(/Duplicate words: LOVE/)).toBeTruthy();
  });

  it('shows the field label', () => {
    render_();
    expect(screen.getByText('Enter texts for Word Search')).toBeTruthy();
  });

  it('flags stripped characters as the user types and clears on valid input', () => {
    render_();
    const message = 'Only letters a–z, A–Z are allowed';
    fireEvent.change(input(), { target: { value: '123' } });
    expect(screen.getByText(message)).toBeTruthy();
    fireEvent.change(input(), { target: { value: 'ab1' } });
    expect(input().value).toBe('ab');
    expect(screen.getByText(message)).toBeTruthy();
    fireEvent.change(input(), { target: { value: 'abc' } });
    expect(screen.queryByText(message)).toBeNull();
  });

  it('does not flag whitespace or commas that arrive without a keydown (drop, autofill)', () => {
    render_();
    const message = 'Only letters a–z, A–Z are allowed';
    for (const value of ['sun moon', 'sun,moon', 'sun\nmoon']) {
      fireEvent.change(input(), { target: { value } });
      expect(screen.queryByText(message)).toBeNull();
    }
    // the bug let a bare "s" through and rejected the space: "s1" must still be flagged
    fireEvent.change(input(), { target: { value: 's1' } });
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('flags stripped characters in a paste', () => {
    render_();
    fireEvent.paste(input(), { clipboardData: { getData: () => 'ab1 cd' } });
    expect(screen.getByText('Only letters a–z, A–Z are allowed')).toBeTruthy();
    expect(screen.getByLabelText('Remove ab')).toBeTruthy();
  });

  it('enforces the word cap on Generate like the buyer does', () => {
    render_();
    const many = Array.from({ length: 21 }, (_, i) => 'W'.repeat(i + 1)).join(' ');
    fireEvent.paste(input(), { clipboardData: { getData: () => many } });
    generate();
    expect(state.updateLayer).not.toHaveBeenCalled();
    expect(screen.getByText(/Each word can have up to 20 letters|up to 20 words/)).toBeTruthy();
  });
});
