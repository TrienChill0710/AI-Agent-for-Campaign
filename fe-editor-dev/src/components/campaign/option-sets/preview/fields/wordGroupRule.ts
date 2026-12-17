import { checkWordList, type PersonalizationInput } from '@makeit-pod/core/artwork/plugin/api';
import type { WordDraftRule } from '@/components/artwork/editor/panels/shared/useWordRuleDraft';

export type WordListInput = Extract<PersonalizationInput, { format: 'WORD_LIST' }>;

/** What ends a word when the group names nothing: core's default (newline or comma). */
const DEFAULT_SEPARATOR = '[\\n,]+';

/**
 * How the tag field of group `index` of `input` accepts words. A word is checked alone by
 * core's `checkWordList`, so the field refuses exactly what the option's value cannot hold.
 */
export function wordGroupRuleOf(input: WordListInput, index: number): WordDraftRule {
  const group = input.groups[index];
  const alone = (word: string) => input.groups.map((_, at) => (at === index ? [word] : []));
  return {
    maxTags: group.maxWords,
    separator: new RegExp(group.separator ?? DEFAULT_SEPARATOR),
    isValid: (word) => checkWordList(input, alone(word)) === null,
    invalidMessage: group.invalidMessage ?? 'Some words have characters that are not allowed',
    limitMessage: `Up to ${group.maxWords} ${group.label.toLowerCase()}`,
  };
}
