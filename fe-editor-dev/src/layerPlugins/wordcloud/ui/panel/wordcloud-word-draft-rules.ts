import {
  MAX_MAIN_WORDS,
  MAX_OTHER_WORDS,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import {
  isValidMainWord,
  isValidOtherWord,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/word-rules';
import type { WordDraftRule } from '@/components/artwork/editor/panels/shared/useWordRuleDraft';
import { WC_MESSAGES } from './wordcloud-panel-options';

/** Main words: up to 3 tags, no spaces; space or comma ends one. Seller panel and buyer preview. */
export const WC_MAIN_WORD_RULE: WordDraftRule = {
  maxTags: MAX_MAIN_WORDS,
  separator: /[\s,]+/,
  isValid: isValidMainWord,
  invalidMessage: WC_MESSAGES.mainInvalid,
  limitMessage: WC_MESSAGES.mainLimit,
};

/** Other words: up to 10, spaces kept inside a word; Enter or comma ends one. */
export const WC_OTHER_WORDS_RULE: WordDraftRule = {
  maxTags: MAX_OTHER_WORDS,
  separator: /[\n,]+/,
  isValid: isValidOtherWord,
  invalidMessage: WC_MESSAGES.otherInvalid,
  limitMessage: WC_MESSAGES.otherLimit,
};
