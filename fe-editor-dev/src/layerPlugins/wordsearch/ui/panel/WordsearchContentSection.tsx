'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import GenerateButton from '@/components/artwork/editor/panels/shared/GenerateButton';
import WordTagField from '@/components/artwork/editor/panels/shared/WordTagField';
import { wordsearchErrorMessage } from '@makeit-pod/core/artwork/layers/wordsearch/engine/fit-error-message';
import { wordLimitMessage } from '@makeit-pod/core/artwork/layers/wordsearch/engine/validate-words';
import type { WordsearchConfig } from '@makeit-pod/core/artwork/layers/wordsearch/engine/types';
import { useWordsearchRegenerate } from '../useWordsearchRegenerate';
import { useWordsearchWordsDraft } from './useWordsearchWordsDraft';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';

/**
 * Words field + Generate. Keyed by layer + stored words by the tab, so selecting another
 * layer or undo/redo resets the draft to what the layer holds. Zero words is allowed: the
 * grid is then random letters with nothing to highlight.
 */
export default function WordsearchContentSection({
  config,
}: {
  config: WordsearchConfig;
}): React.ReactElement {
  const regenerate = useWordsearchRegenerate();
  const draft = useWordsearchWordsDraft(config.words);

  const handleGenerate = () => {
    const words = draft.collect();
    const limit = wordLimitMessage(words);
    if (limit) {
      draft.setError(limit);
      return;
    }
    const outcome = regenerate({ words });
    if (outcome.error) {
      draft.setError(wordsearchErrorMessage(outcome.error, outcome.words));
      return;
    }
    draft.reset(words);
  };

  return (
    <PanelSection title='Content'>
      <div className='flex flex-col gap-3' onPointerDown={stopCanvasPointerDown}>
        <span className='t12-medium text-(--content-neutral-medium)'>
          Enter texts for Word Search
        </span>
        <WordTagField
          draft={draft}
          ariaLabel='Add word'
          hint={<>Words separated by &quot;Space&quot;, &quot;Enter&quot; or &quot;,&quot;</>}
        />
        <GenerateButton onPress={handleGenerate} />
      </div>
    </PanelSection>
  );
}
