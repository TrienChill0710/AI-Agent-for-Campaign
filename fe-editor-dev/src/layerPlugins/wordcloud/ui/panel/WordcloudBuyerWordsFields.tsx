'use client';

import type React from 'react';
import BuyerPreviewRulesList from '@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewRulesList';
import WordTagField from '@/components/artwork/editor/panels/shared/WordTagField';
import type { WordTagDraft } from '@/components/artwork/editor/panels/shared/useWordTagDraft';
import { WC_BUYER_RULES } from './wordcloud-panel-options';

/**
 * The words a buyer types for a Word Cloud: main words and other words as two tag fields,
 * and their input rules. One block for the editor's buyer preview and the campaign's option
 * preview, so both read the same.
 */
export default function WordcloudBuyerWordsFields({
  main,
  others,
}: {
  main: WordTagDraft;
  others: WordTagDraft;
}): React.ReactElement {
  return (
    <div className='flex flex-col gap-3'>
      <WordTagField draft={main} label='Enter main word' hint={null} placeholder='e.g. Family' />
      <WordTagField
        draft={others}
        label='Enter other words'
        hint={null}
        placeholder='e.g. Love, Home, Summer 24'
      />
      <BuyerPreviewRulesList rules={WC_BUYER_RULES} />
    </div>
  );
}
