'use client';

import { useCallback, useMemo } from 'react';
import { useWordTagDraft, type WordTagPolicy, type WordTagState } from './useWordTagDraft';

/** How one tag field accepts words (e.g. a Word Cloud's main words: up to 3, no spaces). */
export interface WordDraftRule {
  maxTags: number;
  /** Ends a word while typing or pasting. */
  separator: RegExp;
  isValid: (word: string) => boolean;
  invalidMessage: string;
  limitMessage: string;
}

interface AddOutcome {
  words: string[];
  /** The refused word and every word after it, left in the field to fix (comma-separated). */
  rest: string;
  error: string | null;
}

const clean = (raw: string) => raw.trim().replace(/\s+/g, ' ');
const sameWord = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Appends `parts` in order. A word differing only by case from one already there is merged
 * (the first spelling kept); the first invalid word, or one past the limit, stops it: it is
 * refused (never fixed up) and stays in the field with the words after it, and the error.
 */
export function addWords(current: string[], parts: string[], rule: WordDraftRule): AddOutcome {
  const words = [...current];
  // Only appends: same length = nothing added; keep the array so effects keyed on it stay quiet.
  const unchanged = (next: string[]) => next.length === current.length;
  for (let i = 0; i < parts.length; i++) {
    const word = clean(parts[i]);
    if (!word || words.some((w) => sameWord(w, word))) continue;
    const error = !rule.isValid(word)
      ? rule.invalidMessage
      : words.length >= rule.maxTags
        ? rule.limitMessage
        : null;
    if (error) {
      const rest = [
        word,
        ...parts
          .slice(i + 1)
          .map(clean)
          .filter(Boolean),
      ].join(', ');
      return { words: unchanged(words) ? current : words, rest, error };
    }
    words.push(word);
  }
  return { words: unchanged(words) ? current : words, rest: '', error: null };
}

/** The shared tag field's steps under one rule (pure: see `WordTagPolicy`). */
function rulePolicy(rule: WordDraftRule): WordTagPolicy {
  const apply = (state: WordTagState, parts: string[], pending: string): WordTagState => {
    const outcome = addWords(state.words, parts, rule);
    if (outcome.error) return { words: outcome.words, draft: outcome.rest, error: outcome.error };
    const typed = clean(pending);
    const error = typed && !rule.isValid(typed) ? rule.invalidMessage : null;
    return { words: outcome.words, draft: pending, error };
  };
  const type = (state: WordTagState, raw: string) => {
    const parts = raw.split(rule.separator);
    const pending = parts.pop() ?? '';
    return apply(state, parts, pending);
  };
  return {
    type,
    commit: (state) => (clean(state.draft) ? apply(state, [state.draft], '') : state),
    // A one-line input drops the line breaks of a pasted list: split it here instead.
    paste: (state, text) => (rule.separator.test(text) ? type(state, state.draft + text) : null),
  };
}

/**
 * Tags under one rule: a word it refuses stays in the field with the reason. Separators typed
 * or pasted end a word, Enter commits the typed one (see `useWordTagDraft`).
 */
export function useWordRuleDraft(initial: string[], rule: WordDraftRule) {
  const policy = useMemo(() => rulePolicy(rule), [rule]);
  const field = useWordTagDraft(initial, policy);
  const { words, draft } = field;

  /** Tags plus the typed word, for Generate; `error` when the typed word is refused. */
  const collect = useCallback(
    (): AddOutcome => addWords(words, [draft], rule),
    [words, draft, rule],
  );

  return { ...field, collect, commit: field.reset };
}
