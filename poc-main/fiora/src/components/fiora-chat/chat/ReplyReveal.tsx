'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { tokenizeRichText } from '../engine/richText';
import { FIORA_BLOCK_STAGGER_MS, FIORA_WORD_FADE_MS, FIORA_WORD_STAGGER_MS } from '../motion';
import styles from './ReplyReveal.module.css';

/** How long the word-by-word fade needs for `text`, then one beat before the blocks. */
function streamedMs(text: string) {
  const words = tokenizeRichText(text).length;
  return Math.max(0, words - 1) * FIORA_WORD_STAGGER_MS + FIORA_WORD_FADE_MS;
}

export interface ReplyRevealProps {
  /** The streamed text above the blocks; the blocks wait for it. Omit to show at once. */
  text?: string;
  children: ReactNode;
  /** Let the blocks' hover states bleed past the thread padding. */
  allowBleed?: boolean;
}

/**
 * Fiora/Reply reveal — the result blocks (callout, options, actions) follow the
 * streamed text: they fold open once its last word has faded in.
 */
export function ReplyReveal({ text, children, allowBleed }: ReplyRevealProps) {
  const [shown, setShown] = useState(!text);
  useEffect(() => {
    if (!text) return;
    const timer = window.setTimeout(
      () => setShown(true),
      streamedMs(text) + FIORA_BLOCK_STAGGER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [text]);
  return (
    <div
      className={styles.root}
      data-allow-bleed={allowBleed || undefined}
      data-visible={shown}
      inert={!shown}
    >
      <div>
        <div className={styles.stack}>{shown && children}</div>
      </div>
    </div>
  );
}
