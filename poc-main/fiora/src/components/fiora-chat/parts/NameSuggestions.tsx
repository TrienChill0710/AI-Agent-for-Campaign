'use client';

import { Sparkles } from 'lucide-react';
import styles from './NameSuggestions.module.css';

export interface NameSuggestionsProps {
  names: string[];
  /** Highlighted option (keyboard), if any. */
  active?: number;
  onPick: (name: string) => void;
  onGenerateMore?: () => void;
  note?: string;
  /** New names are on their way: options show skeleton bars. */
  loading?: boolean;
  /** Pointer over a name (null when it leaves): the field can show it as a ghost. */
  onHover?: (name: string | null) => void;
}

/**
 * Fiora/Name suggestions — popover under the rename field in the Layer panel.
 * Picking a name only fills the field; Enter saves it.
 */
export function NameSuggestions({
  names,
  active,
  onPick,
  onGenerateMore,
  note = 'Based on your latest naming style',
  loading,
  onHover,
}: NameSuggestionsProps) {
  return (
    <div className={styles.root} role='listbox' aria-label='Name suggestions'>
      <p className={styles.note}>{note}</p>
      {loading &&
        names.map((name) => <span key={name} className={styles.skeleton} aria-hidden='true' />)}
      {!loading &&
        names.map((name, index) => (
          <button
            key={name}
            type='button'
            role='option'
            aria-selected={index === active}
            className={styles.option}
            // Keep focus in the rename field.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(name)}
            onPointerEnter={() => onHover?.(name)}
            onPointerLeave={() => onHover?.(null)}
          >
            {name}
          </button>
        ))}
      {onGenerateMore && (
        <>
          <span className={styles.divider} aria-hidden='true' />
          <button
            type='button'
            className={styles.more}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onGenerateMore}
          >
            <Sparkles size={14} />
            Generate more
          </button>
        </>
      )}
    </div>
  );
}
