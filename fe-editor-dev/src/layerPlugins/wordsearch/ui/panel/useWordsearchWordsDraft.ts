'use client';

import { useCallback, useMemo } from 'react';
import {
  useWordTagDraft,
  type WordTagPolicy,
  type WordTagState,
} from '@/components/artwork/editor/panels/shared/useWordTagDraft';
import {
  lettersOnly,
  WORD_SEPARATOR as SEPARATOR,
} from '@makeit-pod/core/artwork/layers/wordsearch/engine/parse-words';

const INVALID_CHARS_MESSAGE = 'Only letters a–z, A–Z are allowed';

/** Anything but letters and word separators was typed or pasted (it gets stripped). */
const hasStrippedChars = (raw: string) => /[^A-Za-z\s,]/.test(raw);

/** Space, Enter and `,` end a word; anything but letters is stripped, with a message. */
function wordsearchPolicy(sanitize: (raw: string) => string): WordTagPolicy {
  const add = (state: WordTagState, parts: string[]): WordTagState => {
    const next = parts.map(sanitize).filter(Boolean);
    // A commit only answers for its own characters: a Generate error stays (a blur that turns
    // the typed word into a tag does not fix the list) until the next keystroke or Generate.
    const error = parts.some(hasStrippedChars)
      ? INVALID_CHARS_MESSAGE
      : state.error === INVALID_CHARS_MESSAGE
        ? null
        : state.error;
    return { ...state, words: next.length ? [...state.words, ...next] : state.words, error };
  };
  return {
    commitKeys: [',', ' '],
    type: (state, raw) => {
      const parts = raw.split(SEPARATOR);
      const pending = sanitize(parts.pop() ?? '');
      const words = parts.length ? add(state, parts).words : state.words;
      return { words, draft: pending, error: hasStrippedChars(raw) ? INVALID_CHARS_MESSAGE : null };
    },
    commit: (state) => (state.draft === '' ? state : { ...add(state, [state.draft]), draft: '' }),
    paste: (state, text) =>
      SEPARATOR.test(text.trim()) ? add(state, text.split(SEPARATOR)) : null,
    // A Generate error about the list stays until the next Generate.
    clearErrorOnRemove: false,
  };
}

/**
 * Word list being edited next to the Generate button. Nothing reaches the layer until
 * Generate: the grid only ever changes together with its words. A paste is split on the
 * same separators as typing; IME composition is left alone (see `useWordTagDraft`).
 */
export function useWordsearchWordsDraft(initial: string[]) {
  // Words keep the typed case (seller and buyer alike): "Ashley" and "ashLey" are different words.
  const policy = useMemo(() => wordsearchPolicy(lettersOnly), []);
  const field = useWordTagDraft(initial, policy);
  const { words, draft } = field;

  /** Words to generate with: the chips plus whatever is still typed in the field. */
  const collect = useCallback(() => {
    const pending = lettersOnly(draft);
    return pending ? [...words, pending] : words;
  }, [draft, words]);

  return { ...field, collect };
}
