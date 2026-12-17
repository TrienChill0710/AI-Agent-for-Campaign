import { describe, expect, it } from 'vitest';
import { WORDCLOUD_BUYER_INPUT } from '@makeit-pod/core/artwork/layers/wordcloud/personalization';
import { type WordListInput, wordGroupRuleOf } from '../fields/wordGroupRule';

const input: WordListInput = {
  format: 'WORD_LIST',
  groups: [
    { label: 'Main words', maxWords: 2, maxWordLength: 5, pattern: '^[A-Z]+$' },
    { label: 'Other words', maxWords: 4, separator: '[\\s,]+', invalidMessage: 'No digits' },
  ],
};

describe('wordGroupRuleOf', () => {
  it('takes the group limits and separator', () => {
    const main = wordGroupRuleOf(input, 0);
    expect(main.maxTags).toBe(2);
    expect(main.limitMessage).toBe('Up to 2 main words');
    expect(main.separator.test('\n')).toBe(true);
    expect(main.separator.test(' ')).toBe(false);
    expect(wordGroupRuleOf(input, 1).separator.test(' ')).toBe(true);
  });

  it('refuses what the group cannot hold, as core checks it', () => {
    const main = wordGroupRuleOf(input, 0);
    expect(main.isValid('ABC')).toBe(true);
    expect(main.isValid('abc')).toBe(false);
    expect(main.isValid('ABCDEF')).toBe(false);
    expect(main.invalidMessage).toBe('Some words have characters that are not allowed');
    expect(wordGroupRuleOf(input, 1).invalidMessage).toBe('No digits');
  });

  it('refuses the encoding marks in a group that is not the last', () => {
    const loose: WordListInput = {
      format: 'WORD_LIST',
      groups: [
        { label: 'First', maxWords: 3 },
        { label: 'Last', maxWords: 3 },
      ],
    };
    expect(wordGroupRuleOf(loose, 0).isValid('a|b')).toBe(false);
    expect(wordGroupRuleOf(loose, 0).isValid('-')).toBe(false);
    expect(wordGroupRuleOf(loose, 1).isValid('a|b')).toBe(true);
  });

  it("matches the Word Cloud's own rules", () => {
    const other = wordGroupRuleOf(WORDCLOUD_BUYER_INPUT, 1);
    expect(other.isValid('Summer 24')).toBe(true);
    expect(wordGroupRuleOf(WORDCLOUD_BUYER_INPUT, 0).isValid('Summer 24')).toBe(false);
  });
});
