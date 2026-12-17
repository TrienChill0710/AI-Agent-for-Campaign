import { type CSSProperties, useMemo } from 'react';
import { tokenizeRichText } from '../engine/richText';
import styles from './StreamedText.module.css';

/**
 * Lead and result text. Every word fades in on its own, one shortly after the
 * other (FIORA_WORD_STAGGER_MS apart); no caret, no movement.
 */
export function StreamedText({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeRichText(text), [text]);
  return (
    <p className={styles.text}>
      {tokens.map((token, index) => {
        const style = { '--fiora-word-index': index } as CSSProperties;
        return token.bold ? (
          <strong key={index} className={styles.word} style={style}>
            {token.text}
          </strong>
        ) : (
          <span key={index} className={styles.word} style={style}>
            {token.text}
          </span>
        );
      })}
    </p>
  );
}
