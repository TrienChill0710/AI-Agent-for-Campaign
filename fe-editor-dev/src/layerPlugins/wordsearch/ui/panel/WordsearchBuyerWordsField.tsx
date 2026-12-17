'use client';

import type React from 'react';
import BuyerPreviewRulesList from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewRulesList';
import WordTagField from '@/components/artwork/editor/panels/shared/WordTagField';
import type { WordTagDraft } from '@/components/artwork/editor/panels/shared/useWordTagDraft';

export const WORDSEARCH_BUYER_RULES = [
  'Only use alphabet characters (a-z, A-Z), DO NOT use numbers or special characters.',
  'For the same name, vary the capitalization i.e Ashley/ashLey.',
  'Separate names by typing space, enter or comma.',
];

export const WORDSEARCH_BUYER_PLACEHOLDER = 'e.g. Family';

/**
 * The words a buyer types for a Word Search: a tag field and its input rules. One field for
 * the editor's buyer preview and the campaign's option preview, so both read the same.
 */
export default function WordsearchBuyerWordsField({
  draft,
  ariaLabel,
  error,
  placeholder = WORDSEARCH_BUYER_PLACEHOLDER,
}: {
  draft: WordTagDraft;
  ariaLabel: string;
  error: string | null;
  placeholder?: string;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-2'>
      <WordTagField
        draft={draft}
        ariaLabel={ariaLabel}
        error={error}
        hint={null}
        placeholder={placeholder}
      />
      <BuyerPreviewRulesList rules={WORDSEARCH_BUYER_RULES} />
    </div>
  );
}
