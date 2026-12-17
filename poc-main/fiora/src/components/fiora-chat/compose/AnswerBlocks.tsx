'use client';

import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useRef, useState } from 'react';
import { StreamedText } from '../chat/StreamedText';
import { tokenizeRichText } from '../engine/richText';
import type { QuestionAnswer } from '../engine/types';
import {
  FIORA_BLOCK_STAGGER_MS,
  FIORA_WORD_FADE_MS,
  FIORA_WORD_STAGGER_MS,
  useFioraBlockMotion,
} from '../motion';
import { ActionRow } from '../parts/ActionRow';
import { Callout } from '../parts/Callout';
import { Completion } from '../parts/Completion';
import { FioraButton } from '../parts/FioraButton';
import { LayerText } from '../parts/LayerText';
import { PlanList } from '../parts/PlanList';
import { QuestionCard } from '../parts/QuestionCard';
import { ResponseActions } from '../parts/ResponseActions';
import styles from './AnswerBlocks.module.css';
import { FormCard } from './FormCard';
import type { AnswerBlock } from './types';

export interface AnswerBlocksProps {
  blocks: AnswerBlock[];
  /** Blocks already on screen when mounted show as they are (no entrance). */
  settled?: boolean;
  disabled?: boolean;
  /** `label`: what the user pressed, when it differs from the block's own button labels (forms). */
  onAction?: (blockId: string, actionId: string, label?: string) => void;
  onAnswer?: (blockId: string, answers: QuestionAnswer[] | 'skip') => void;
  onSelectLayer?: (layerId: string) => void;
  renderCustom?: (blockId: string) => ReactNode;
  /** Fixed gap between block entrances, in ms. Default: wait for streamed text. */
  stagger?: number;
  /** 16 above the first block, e.g. under "Worked for". */
  spaced?: boolean;
}

/**
 * Draws a reply's answer blocks in list order. Each block is its own
 * component: it enters a beat after the one before it, and when the reply
 * drops it from the list it drifts up, fades and folds away.
 */
export function AnswerBlocks({
  blocks,
  settled,
  disabled,
  onAction,
  onAnswer,
  onSelectLayer,
  renderCustom,
  spaced,
  stagger,
}: AnswerBlocksProps) {
  const { blockMotion } = useFioraBlockMotion();
  // Each block waits for the one before it: a beat, or for streamed text, its
  // last word. Offsets count from when the list first mounted, so a block
  // added later (after a pick, say) enters right away.
  const mountedAt = useRef(performance.now());
  const elapsed = performance.now() - mountedAt.current;
  let offset = 0;
  const delays = blocks.map((block) => {
    const delay = Math.max(0, offset - elapsed);
    offset +=
      stagger ??
      (block.type === 'text' || block.type === 'completion'
        ? streamedMs(block.text)
        : FIORA_BLOCK_STAGGER_MS);
    return delay;
  });
  return (
    <div
      className={[styles.stack, spaced && blocks.length > 0 && styles.spaced]
        .filter(Boolean)
        .join(' ')}
    >
      <AnimatePresence initial={!settled}>
        {blocks.map((block, index) => (
          <motion.div
            key={block.id}
            className={styles.block}
            {...blockMotion}
            initial={
              index === 0 && (block.type === 'text' || block.type === 'completion')
                ? { opacity: 1 }
                : blockMotion.initial
            }
            transition={{
              ...blockMotion.transition,
              delay: delays[index] / 1000,
            }}
          >
            {renderBlock(block)}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  function renderBlock(block: AnswerBlock): ReactNode {
    switch (block.type) {
      case 'text':
        return <StreamedText text={block.text} />;
      case 'layerText':
        return <LayerText parts={block.parts} onSelectLayer={onSelectLayer} />;
      case 'plan':
        return <PlanList items={block.items} />;
      case 'callout':
        return <Callout tone={block.tone} title={block.title} body={block.body ?? ''} />;
      case 'question':
        return (
          <QuestionCard
            spec={block.spec}
            disabled={disabled}
            onSubmit={(answers) => onAnswer?.(block.id, answers)}
            onSkip={() => onAnswer?.(block.id, 'skip')}
          />
        );
      case 'actions':
        return (
          <ActionRow>
            {block.actions.map((action) => (
              <FioraButton
                key={action.id}
                emphasis={action.role}
                isDisabled={disabled}
                onPress={() => onAction?.(block.id, action.id)}
              >
                {action.label}
              </FioraButton>
            ))}
          </ActionRow>
        );
      case 'completion':
        return (
          <Completion
            text={block.text}
            recovery={block.recovery}
            suggestions={block.suggestions}
            disabled={disabled}
            onAction={(id) => onAction?.(block.id, id)}
          />
        );
      case 'form':
        return (
          <FormCard
            question={block.question}
            form={block.form}
            disabled={disabled}
            onSubmit={(id, label) => onAction?.(block.id, id, label)}
          />
        );
      case 'responseActions':
        return (
          <Feedback
            text={block.copyText}
            onRetry={block.retry ? () => onAction?.(block.id, 'retry') : undefined}
          />
        );
      case 'custom':
        return renderCustom?.(block.id);
    }
  }
}

function Feedback({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const [feedback, setFeedback] = useState<'up' | 'down'>();
  return (
    <ResponseActions
      onCopy={() => void navigator.clipboard?.writeText(text.replaceAll('**', ''))}
      feedback={feedback}
      onFeedback={setFeedback}
      onRetry={onRetry}
    />
  );
}

/** How long the word-by-word fade of `text` takes, plus one beat. */
function streamedMs(text: string) {
  const words = tokenizeRichText(text).length;
  return (
    Math.max(0, words - 1) * FIORA_WORD_STAGGER_MS + FIORA_WORD_FADE_MS + FIORA_BLOCK_STAGGER_MS
  );
}
