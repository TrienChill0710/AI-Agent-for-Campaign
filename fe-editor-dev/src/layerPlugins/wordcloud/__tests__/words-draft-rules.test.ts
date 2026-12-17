import { describe, expect, it } from 'vitest';
import {
  MAX_MAIN_WORDS,
  MAX_OTHER_WORDS,
  MAX_WORD_LENGTH,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import { addWords } from '@/components/artwork/editor/panels/shared/useWordRuleDraft';
import { WC_MAIN_WORD_RULE, WC_OTHER_WORDS_RULE } from '../ui/panel/wordcloud-word-draft-rules';
import { WC_MESSAGES, WC_WARP_OPTIONS } from '../ui/panel/wordcloud-panel-options';

const other = WC_OTHER_WORDS_RULE;
const main = WC_MAIN_WORD_RULE;
const tags = (count: number) => Array.from({ length: count }, (_, i) => `W${i}`);

describe('addWords', () => {
  it('returns the same array when nothing was added (effects keyed on it stay quiet)', () => {
    const current = ['Love'];
    expect(addWords(current, ['', 'love'], other).words).toBe(current);
    expect(addWords(current, ['Home'], other).words).not.toBe(current);
  });

  it('trims, collapses inner spaces and merges case duplicates keeping the first', () => {
    expect(addWords(['Love'], ['  Summer   24 ', 'LOVE', 'love', 'Home'], other)).toEqual({
      words: ['Love', 'Summer 24', 'Home'],
      rest: '',
      error: null,
    });
  });

  it('refuses (never fixes) a word with diacritics or symbols, keeping it to edit', () => {
    expect(addWords([], ['Joy', 'Café', 'Home'], other)).toEqual({
      words: ['Joy'],
      rest: 'Café, Home',
      error: WC_MESSAGES.otherInvalid,
    });
    expect(addWords([], ['A'.repeat(MAX_WORD_LENGTH + 1)], other).error).toBe(
      WC_MESSAGES.otherInvalid,
    );
  });

  it('stops at the limit and returns the word that did not fit', () => {
    expect(addWords(tags(MAX_OTHER_WORDS), ['Extra'], other)).toEqual({
      words: tags(MAX_OTHER_WORDS),
      rest: 'Extra',
      error: WC_MESSAGES.otherLimit,
    });
  });

  it(`main words: up to ${MAX_MAIN_WORDS}, no spaces`, () => {
    expect(addWords([], ['Family', 'Home'], main).words).toEqual(['Family', 'Home']);
    expect(addWords(tags(MAX_MAIN_WORDS), ['Extra'], main).error).toBe(WC_MESSAGES.mainLimit);
    expect(addWords([], ['My Family'], main).error).toBe(WC_MESSAGES.mainInvalid);
  });
});

describe('wordcloud picker options', () => {
  it('lists warps in the Figma picker order (16282:113283)', () => {
    expect(WC_WARP_OPTIONS.map((o) => o.label)).toEqual([
      'Bend1',
      'Bend2',
      'Bowtie1',
      'Hero1',
      'Hero2',
      'Hero3',
      'Hero4',
      'Pinch1',
      'Pinch2',
      'Roof',
      'Slope1',
      'Slope2',
      'Straight',
      'Valley',
      'Wave1',
      'Wave2',
      'Zigzag1',
      'Zigzag2',
    ]);
  });
});
