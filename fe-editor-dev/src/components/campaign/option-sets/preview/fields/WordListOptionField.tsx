'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import WordTagField from '@/components/artwork/editor/panels/shared/WordTagField';
import {
  useWordRuleDraft,
  type WordDraftRule,
} from '@/components/artwork/editor/panels/shared/useWordRuleDraft';
import { decodeWordList, encodeWordList } from '@makeit-pod/core/artwork/plugin/api';
import type { InputOptionFieldProps } from '../types';
import { checkOptionValue } from './checkOptionValue';
import { type WordListInput, wordGroupRuleOf } from './wordGroupRule';

/** Waits this long after the last change before checking the words against the layer. */
const CHECK_DELAY_MS = 300;

const sameWords = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((word, index) => word === b[index]);

/** One group's tags. Sends its committed words up; takes new ones from outside. */
function WordGroupField({
  rule,
  words,
  onWords,
  label,
  ariaLabel,
  placeholder,
  error,
}: {
  rule: WordDraftRule;
  words: string[];
  onWords: (words: string[]) => void;
  label?: string;
  ariaLabel: string;
  placeholder?: string;
  error: string | null;
}): React.ReactElement {
  const draft = useWordRuleDraft(words, rule);
  const sent = useRef(words);
  const committed = draft.words;
  const { reset } = draft;

  useEffect(() => {
    if (sameWords(committed, sent.current)) return;
    sent.current = committed;
    onWords(committed);
  }, [committed, onWords]);

  // The value changed from outside (a scenario picked, the preview cleared): show its words.
  useEffect(() => {
    if (sameWords(words, sent.current)) return;
    sent.current = words;
    reset(words);
  }, [words, reset]);

  const name = label ? { label, ariaLabel } : { ariaLabel };
  return (
    <WordTagField
      {...name}
      draft={draft}
      hint={null}
      placeholder={placeholder}
      error={draft.error ?? error}
    />
  );
}

/**
 * A `WORD_LIST` option: one tag field per group of words, written into the option's one text
 * by core's `encodeWordList`, so the preview, the save and the print read a plain text value.
 * Only committed tags are sent; once they settle they are checked against the source layer
 * (the kind says why they cannot be used, and the preview then keeps the seller's layer).
 */
export default function WordListOptionField({
  option,
  value,
  onChange,
  input,
  sourceLayer,
  facet,
}: InputOptionFieldProps<WordListInput>): React.ReactElement {
  const rules = useMemo(
    () => input.groups.map((_, index) => wordGroupRuleOf(input, index)),
    [input],
  );
  const groups = useMemo(
    () => (value.text.trim() ? decodeWordList(input, value.text) : input.groups.map(() => [])),
    [input, value.text],
  );
  const setters = useMemo(
    () =>
      input.groups.map((_, index) => (words: string[]) => {
        const next = groups.map((group, at) => (at === index ? words : group));
        onChange({ text: next.some((group) => group.length) ? encodeWordList(next) : '' });
      }),
    [input, groups, onChange],
  );

  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      checkOptionValue(input, sourceLayer, facet, value.text)
        .catch(() => null)
        .then((reason) => {
          if (current) setError(reason);
        });
    }, CHECK_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [input, sourceLayer, facet, value.text]);

  const single = input.groups.length === 1;
  const last = input.groups.length - 1;
  return (
    <div className='flex flex-col gap-3'>
      {input.groups.map((group, index) => (
        <WordGroupField
          key={group.label}
          rule={rules[index]}
          words={groups[index] ?? []}
          onWords={setters[index]}
          label={single ? undefined : group.label}
          ariaLabel={single ? option.label : group.label}
          placeholder={single ? option.settings.placeholder || undefined : undefined}
          error={index === last ? error : null}
        />
      ))}
    </div>
  );
}
