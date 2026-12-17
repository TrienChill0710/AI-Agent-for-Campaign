'use client';

import type { CSSProperties } from 'react';
import { ContextChip } from './ContextChip';
import styles from './LayerText.module.css';

/** Plain words, or a layer the answer points at. */
export type LayerTextPart = string | { layerId: string; label: string };

export interface LayerTextProps {
  parts: LayerTextPart[];
  /** Pressing a layer chip selects that layer on the canvas. */
  onSelectLayer?: (layerId: string) => void;
}

/**
 * Fiora/Answer · Text + layer — a sentence that names layers inline
 * ("Created [Hero poster] and [Event details] on the canvas."). Each word and
 * chip fades in one by one, like streamed text.
 */
export function LayerText({ parts, onSelectLayer }: LayerTextProps) {
  let index = 0;
  const order = () => ({ '--fiora-word-index': index++ }) as CSSProperties;
  return (
    <p className={styles.text}>
      {parts.flatMap((part, partIndex) => {
        if (typeof part !== 'string') {
          return (
            <button
              key={`layer-${part.layerId}`}
              type='button'
              className={`${styles.layer} ${styles.word}`}
              style={order()}
              aria-label={`Select ${part.label} on the canvas`}
              onClick={() => onSelectLayer?.(part.layerId)}
            >
              <ContextChip kind='layer' label={part.label} />
            </button>
          );
        }
        return part
          .split(/(\s+)/)
          .filter(Boolean)
          .map((word, wordIndex) =>
            /^\s+$/.test(word) ? (
              word
            ) : (
              <span key={`${partIndex}-${wordIndex}`} className={styles.word} style={order()}>
                {word}
              </span>
            ),
          );
      })}
    </p>
  );
}
