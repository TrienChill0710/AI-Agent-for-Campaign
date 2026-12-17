'use client';

import { Button } from 'react-aria-components';
import styles from './SuggestionChips.module.css';

export interface SuggestionChipsProps {
  items: readonly string[];
  onSelect: (item: string) => void;
}

/** Fiora/Suggestion chips — the short follow-ups offered under a finished answer. */
export function SuggestionChips({ items, onSelect }: SuggestionChipsProps) {
  return (
    <div className={styles.root}>
      {items.map((item) => (
        <Button key={item} className={styles.chip} onPress={() => onSelect(item)}>
          {item}
        </Button>
      ))}
    </div>
  );
}
