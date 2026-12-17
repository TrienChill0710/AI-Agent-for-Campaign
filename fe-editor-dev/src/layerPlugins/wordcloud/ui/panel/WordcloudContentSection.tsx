'use client';

import type React from 'react';
import { useState } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import GenerateButton from '@/components/artwork/editor/panels/shared/GenerateButton';
import { MAX_MAIN_WORDS } from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { WordcloudLayoutPatch } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import type { WcRelayoutOutcome } from '../wordcloud-ui.enum';
import { useWordRuleDraft } from '@/components/artwork/editor/panels/shared/useWordRuleDraft';
import WordTagField from '@/components/artwork/editor/panels/shared/WordTagField';
import { WC_MAIN_WORD_RULE, WC_OTHER_WORDS_RULE } from './wordcloud-word-draft-rules';
import { WC_MESSAGES } from './wordcloud-panel-options';

/** A new seed per Generate: same words, new arrangement. */
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

/**
 * Main words + other words + Generate. Keyed by layer and stored words by the tab, so another
 * layer or undo/redo resets the drafts. Words reach the layer only on Generate (BA 2026-12-05),
 * together with their new layout (one undo step).
 */
export default function WordcloudContentSection({
  config,
  relayout,
}: {
  config: WordcloudConfig;
  relayout: (patch: WordcloudLayoutPatch) => Promise<WcRelayoutOutcome>;
}): React.ReactElement {
  const main = useWordRuleDraft(config.mainWords, WC_MAIN_WORD_RULE);
  const others = useWordRuleDraft(config.words, WC_OTHER_WORDS_RULE);
  // Only Generate's own layout spins the button (stepper relayouts do not).
  const [isPending, setIsPending] = useState(false);
  // No tag and nothing typed: Generate is disabled, so say why under the field (TC-WC-B1).
  const mainEmpty = !main.words.length && !main.draft.trim();

  const handleGenerate = async () => {
    const mainOutcome = main.collect();
    const otherOutcome = others.collect();
    if (mainOutcome.error) main.setError(mainOutcome.error);
    if (otherOutcome.error) others.setError(otherOutcome.error);
    if (mainOutcome.error || otherOutcome.error) return;
    const mainWords = mainOutcome.words;
    if (!mainWords.length) {
      main.setError(WC_MESSAGES.mainRequired);
      return;
    }
    main.commit(mainOutcome.words);
    others.commit(otherOutcome.words);
    setIsPending(true);
    try {
      // A failed layout is told once, by the Design tab notice (it also covers the steppers).
      await relayout({ mainWords, words: otherOutcome.words, seed: newSeed() });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <PanelSection title='Content'>
      <div className='flex flex-col gap-3' onPointerDown={stopCanvasPointerDown}>
        <WordTagField
          draft={main}
          label='Main word'
          error={main.error ?? (mainEmpty ? WC_MESSAGES.mainRequired : null)}
          hint={`Up to ${MAX_MAIN_WORDS} words, e.g. Family`}
        />
        <WordTagField
          draft={others}
          label='Other words'
          hint='Words separated by "Enter" or ","'
          maxRows={4}
        />
        <GenerateButton
          isPending={isPending}
          isDisabled={mainEmpty}
          onPress={() => void handleGenerate()}
        />
      </div>
    </PanelSection>
  );
}
