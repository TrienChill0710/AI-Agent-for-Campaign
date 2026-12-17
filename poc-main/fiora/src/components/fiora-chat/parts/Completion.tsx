'use client';

import type { CSSProperties } from 'react';
import { StreamedText } from '../chat/StreamedText';
import { tokenizeRichText } from '../engine/richText';
import { FIORA_WORD_FADE_MS, FIORA_WORD_STAGGER_MS } from '../motion';
import type { ButtonRole } from '../engine/types';
import styles from './Completion.module.css';
import { FioraButton } from './FioraButton';

export interface CompletionAction {
  id: string;
  label: string;
  role?: ButtonRole;
}

export interface CompletionProps {
  /** One sentence: what changed on the canvas. */
  text: string;
  /** Only when something needs fixing: "Retry 2 layers", "Choose another artwork". */
  recovery?: CompletionAction;
  /** 2–3 next steps. None when there is no useful next step. */
  suggestions?: CompletionAction[];
  disabled?: boolean;
  onAction?: (id: string) => void;
  /** Show the sentence at once (no word-by-word stream). */
  still?: boolean;
}

/** Fiora/Answer · Completion — one sentence, an optional recovery button, then suggestion buttons. No Undo. */
export function Completion({
  text,
  recovery,
  suggestions = [],
  disabled,
  onAction,
  still,
}: CompletionProps) {
  const button = (action: CompletionAction) => (
    <FioraButton
      key={action.id}
      emphasis={action.role ?? 'secondary'}
      isDisabled={disabled}
      onPress={() => onAction?.(action.id)}
    >
      {action.label}
    </FioraButton>
  );
  // Buttons fade in once the sentence has streamed in.
  const words = tokenizeRichText(text).length;
  const delay = still ? 0 : Math.max(0, words - 1) * FIORA_WORD_STAGGER_MS + FIORA_WORD_FADE_MS;
  return (
    <div className={styles.root} style={{ '--completion-delay': `${delay}ms` } as CSSProperties}>
      {still ? <p className={styles.text}>{text}</p> : <StreamedText text={text} />}
      {recovery && <div className={styles.row}>{button(recovery)}</div>}
      {suggestions.length > 0 && <div className={styles.row}>{suggestions.map(button)}</div>}
    </div>
  );
}
