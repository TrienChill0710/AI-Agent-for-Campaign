import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CrosswordContentSection from '../CrosswordContentSection';

const mocks = vi.hoisted(() => ({
  words: [] as string[],
  setCrosswordWords: vi.fn((_layer: unknown, next: string[]) => ({ applied: next })),
  updateLayer: vi.fn((_layout: string, _layer: string, fn: (l: unknown) => unknown) => fn({})),
  toast: { warn: vi.fn(), danger: vi.fn() },
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({
    selectedLayoutId: 'layout-1',
    selectedLayer: {
      id: 'layer-1',
      crossword: { words: mocks.words, tileGap: 12, tileCornerRadius: 12, showScore: true },
    },
  }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({ updateLayer: mocks.updateLayer, commitCanvas: vi.fn() }),
  },
}));
vi.mock('@/components/system/Toast/Toast', () => ({ default: mocks.toast }));
vi.mock('@makeit-pod/core/artwork/layers/crossword/commands', () => ({
  setCrosswordWords: mocks.setCrosswordWords,
  patchCrosswordConfig: vi.fn(),
  generateCrosswordFromWords: vi.fn(),
}));

const flush = () => act(async () => void (await vi.advanceTimersByTimeAsync(0)));
const input = () => screen.getByLabelText('Add word') as HTMLInputElement;
const lastWords = () => mocks.setCrosswordWords.mock.calls.at(-1)?.[1];

function type(value: string) {
  fireEvent.change(input(), { target: { value } });
}

beforeEach(() => {
  vi.useFakeTimers();
  mocks.words = [];
  mocks.setCrosswordWords.mockClear();
  mocks.toast.warn.mockClear();
  mocks.toast.danger.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('CrosswordContentSection tag input', () => {
  it.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
    ['comma', ','],
  ])('commits the draft as a word on %s', async (_name, key) => {
    render(<CrosswordContentSection />);
    type('hello');
    fireEvent.keyDown(input(), { key });
    await flush();
    expect(lastWords()).toEqual(['HELLO']);
    expect(input().value).toBe('');
  });

  it('commits the draft on blur', () => {
    render(<CrosswordContentSection />);
    type('apple');
    fireEvent.blur(input());
    expect(lastWords()).toEqual(['APPLE']);
  });

  it('splits pasted text on spaces and commas', () => {
    render(<CrosswordContentSection />);
    fireEvent.paste(input(), { clipboardData: { getData: () => 'a b,c' } });
    expect(lastWords()).toEqual(['A', 'B', 'C']);
  });

  it('removes a word with its x button', () => {
    mocks.words = ['cat', 'dog'];
    render(<CrosswordContentSection />);
    fireEvent.click(screen.getByLabelText('Remove cat'));
    expect(lastWords()).toEqual(['dog']);
  });

  it('removes the last word on Backspace in an empty input', async () => {
    mocks.words = ['cat', 'dog'];
    render(<CrosswordContentSection />);
    fireEvent.keyDown(input(), { key: 'Backspace' });
    await flush();
    expect(lastWords()).toEqual(['cat']);
  });

  it('ignores Enter while composing (IME)', async () => {
    render(<CrosswordContentSection />);
    fireEvent.compositionStart(input());
    type('xin');
    fireEvent.keyDown(input(), { key: 'Enter' });
    await flush();
    expect(mocks.setCrosswordWords).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input());
  });

  it('shows the hint, placeholder and existing tags', () => {
    mocks.words = ['cat'];
    const { rerender } = render(<CrosswordContentSection />);
    expect(screen.getByText(/Words separated by/)).toBeTruthy();
    expect(screen.getByText('cat')).toBeTruthy();
    expect(input().placeholder).toBe('');
    mocks.words = [];
    rerender(<CrosswordContentSection />);
    expect(input().placeholder).toBe('Add word');
  });

  it('shows the empty error on Generate with no words, and the invalid-chars error', () => {
    render(<CrosswordContentSection />);
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(screen.getByText('Content cannot be empty')).toBeTruthy();
    type('123');
    expect(screen.getByText('Words must contain alphabetic characters')).toBeTruthy();
  });
});
