'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';

/** The tags, the word still being typed, and the message under the field. */
export interface WordTagState {
  words: string[];
  draft: string;
  error: string | null;
}

/**
 * How one tag field accepts words. Pure: each step gets the current state and returns the
 * next one, so the hook can apply it as a state update.
 */
export interface WordTagPolicy {
  /** Keys that end the typed word besides Enter (e.g. ',' and ' '). */
  commitKeys?: readonly string[];
  /** The field's text changed (IME composition over). */
  type: (state: WordTagState, raw: string) => WordTagState;
  /** Enter, a commit key or blur: the typed word becomes a tag. */
  commit: (state: WordTagState) => WordTagState;
  /** A paste of `text`; null lets the input take it as typed text (e.g. no separator in it). */
  paste: (state: WordTagState, text: string) => WordTagState | null;
  /** Removing a tag (× or Backspace on an empty field) clears the message. Default true. */
  clearErrorOnRemove?: boolean;
}

/**
 * Tag field state and its input handlers, shared by the word panels (Word Cloud, Word
 * Search). Nothing reaches the layer here: the panel reads `words` / `draft` on Generate.
 * IME composition is left alone; Backspace on an empty field removes the last tag.
 */
export function useWordTagDraft(initial: string[], policy: WordTagPolicy) {
  const [state, setState] = useState<WordTagState>({ words: initial, draft: '', error: null });
  const composing = useRef(false);
  const { commitKeys, type, commit, paste, clearErrorOnRemove = true } = policy;

  const removeAt = useCallback(
    (index: (words: string[]) => number) =>
      setState((s) => ({
        ...s,
        words: s.words.filter((_, i) => i !== index(s.words)),
        error: clearErrorOnRemove ? null : s.error,
      })),
    [clearErrorOnRemove],
  );

  const onDraftChange = useCallback(
    (raw: string) => {
      if (composing.current) setState((s) => ({ ...s, draft: raw }));
      else setState((s) => type(s, raw));
    },
    [type],
  );

  const onCommit = useCallback(() => setState(commit), [commit]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (composing.current || event.nativeEvent.isComposing) return;
      if (event.key === 'Enter' || commitKeys?.includes(event.key)) {
        event.preventDefault();
        onCommit();
      } else if (event.key === 'Backspace' && event.currentTarget.value === '') {
        removeAt((words) => words.length - 1);
      }
    },
    [commitKeys, onCommit, removeAt],
  );

  const onComposition = useCallback(
    (event: React.CompositionEvent<HTMLInputElement>) => {
      composing.current = event.type === 'compositionstart';
      if (!composing.current) onDraftChange(event.currentTarget.value);
    },
    [onDraftChange],
  );

  const onPaste = useCallback(
    (event: React.ClipboardEvent<HTMLInputElement>) => {
      // Decided now (preventDefault or not), from the state this render shows.
      const next = paste(state, event.clipboardData.getData('text'));
      if (!next) return;
      event.preventDefault();
      setState(next);
    },
    [paste, state],
  );

  const onRemove = useCallback((index: number) => removeAt(() => index), [removeAt]);

  const setError = useCallback((error: string | null) => setState((s) => ({ ...s, error })), []);

  /** Replaces the tags and empties the field (after a Generate took them). */
  const reset = useCallback((words: string[]) => setState({ words, draft: '', error: null }), []);

  return {
    ...state,
    setError,
    reset,
    onDraftChange,
    onCommit,
    onKeyDown,
    onPaste,
    onComposition,
    onRemove,
  };
}

export type WordTagDraft = ReturnType<typeof useWordTagDraft>;
