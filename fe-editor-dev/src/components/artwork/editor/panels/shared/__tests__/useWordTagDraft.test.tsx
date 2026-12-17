import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useWordTagDraft, type WordTagPolicy, type WordTagState } from '../useWordTagDraft';
import WordTagField from '../WordTagField';

const add = (s: WordTagState, word: string): WordTagState =>
  word ? { ...s, words: [...s.words, word], draft: '' } : s;

/** Comma ends a word; a paste without a comma is typed text. */
const policy: WordTagPolicy = {
  commitKeys: [','],
  type: (s, raw) => {
    const parts = raw.split(',');
    const draft = parts.pop() ?? '';
    return { ...parts.filter(Boolean).reduce(add, s), draft, error: null };
  },
  commit: (s) => add(s, s.draft.trim()),
  paste: (s, text) => (text.includes(',') ? text.split(',').filter(Boolean).reduce(add, s) : null),
};

function Field({ p = policy }: { p?: WordTagPolicy }) {
  const draft = useWordTagDraft(['One'], p);
  return <WordTagField draft={draft} label='Words' hint='hint' />;
}

const input = () => screen.getByRole('textbox', { name: 'Words' }) as HTMLInputElement;
const chips = () => screen.queryAllByRole('button', { name: /^Remove / }).map((b) => b.textContent);

describe('useWordTagDraft', () => {
  it('ends words on a separator, Enter and a commit key, and labels the field', () => {
    render(<Field />);
    expect(screen.getByText('Words').tagName).toBe('LABEL');
    fireEvent.change(input(), { target: { value: 'Two,Thr' } });
    expect(input().value).toBe('Thr');
    fireEvent.keyDown(input(), { key: 'Enter' });
    fireEvent.change(input(), { target: { value: 'Four' } });
    fireEvent.keyDown(input(), { key: ',' });
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(4);
    expect(input().value).toBe('');
  });

  it('removes the last tag on Backspace in an empty field, clearing the message', () => {
    const { result } = renderHook(() => useWordTagDraft(['A', 'B'], policy));
    act(() => result.current.setError('oops'));
    const event = { key: 'Backspace', currentTarget: { value: '' }, nativeEvent: {} };
    act(() => result.current.onKeyDown(event as never));
    expect(result.current.words).toEqual(['A']);
    expect(result.current.error).toBeNull();
  });

  it('keeps the message on remove when the policy says so', () => {
    const { result } = renderHook(() =>
      useWordTagDraft(['A', 'B'], { ...policy, clearErrorOnRemove: false }),
    );
    act(() => result.current.setError('kept'));
    act(() => result.current.onRemove(0));
    expect(result.current).toMatchObject({ words: ['B'], error: 'kept' });
  });

  it('leaves text typed during IME composition alone until it ends', () => {
    render(<Field />);
    fireEvent.compositionStart(input());
    fireEvent.change(input(), { target: { value: 'a,b' } });
    expect(input().value).toBe('a,b');
    fireEvent.compositionEnd(input(), { target: { value: 'a,b' } });
    expect(input().value).toBe('b');
  });

  it('splits a paste the policy takes, and lets any other paste through', () => {
    render(<Field />);
    const taken = fireEvent.paste(input(), { clipboardData: { getData: () => 'X,Y' } });
    expect(taken).toBe(false); // default prevented
    const passed = fireEvent.paste(input(), { clipboardData: { getData: () => 'plain' } });
    expect(passed).toBe(true);
    expect(chips()).toHaveLength(3);
  });

  it('reset replaces the tags and empties the field', () => {
    const { result } = renderHook(() => useWordTagDraft(['A'], policy));
    act(() => result.current.onDraftChange('typed'));
    act(() => result.current.reset(['Z']));
    expect(result.current).toMatchObject({ words: ['Z'], draft: '', error: null });
  });
});
