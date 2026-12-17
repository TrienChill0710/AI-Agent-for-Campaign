'use client';

import { Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FioraIconButton } from './FioraIconButton';
import styles from './ResponseActions.module.css';
import { SwapIcon } from './SwapIcon';

export interface ResponseActionsProps {
  onCopy: () => void;
  feedback?: 'up' | 'down';
  onFeedback: (feedback: 'up' | 'down' | undefined) => void;
  /** Runs the turn again. */
  onRetry?: () => void;
}

/** Fiora/Response actions — copy and feedback under a finished reply. */
export function ResponseActions({ onCopy, feedback, onFeedback, onRetry }: ResponseActionsProps) {
  const copied = useCopiedFlag();
  return (
    <div className={styles.root}>
      <FioraIconButton
        aria-label={copied.value ? 'Copied' : 'Copy'}
        onPress={() => {
          onCopy();
          copied.flash();
        }}
      >
        <SwapIcon swapKey={copied.value ? 'check' : 'copy'}>
          {copied.value ? <Check size={16} /> : <Copy size={16} />}
        </SwapIcon>
      </FioraIconButton>
      <FioraIconButton
        aria-label='Good response'
        aria-pressed={feedback === 'up'}
        active={feedback === 'up'}
        onPress={() => onFeedback(feedback === 'up' ? undefined : 'up')}
      >
        <ThumbsUp size={16} fill={feedback === 'up' ? 'currentColor' : 'none'} />
      </FioraIconButton>
      <FioraIconButton
        aria-label='Bad response'
        aria-pressed={feedback === 'down'}
        active={feedback === 'down'}
        onPress={() => onFeedback(feedback === 'down' ? undefined : 'down')}
      >
        <ThumbsDown size={16} fill={feedback === 'down' ? 'currentColor' : 'none'} />
      </FioraIconButton>
      {onRetry && (
        <FioraIconButton aria-label='Retry' onPress={onRetry}>
          <RotateCcw size={16} />
        </FioraIconButton>
      )}
    </div>
  );
}

export function useCopiedFlag(ms = 1200) {
  const [value, setValue] = useState(false);
  useEffect(() => {
    if (!value) return;
    const timer = window.setTimeout(() => setValue(false), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return { value, flash: () => setValue(true) };
}
