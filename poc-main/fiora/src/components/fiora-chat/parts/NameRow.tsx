'use client';

import { ArrowRight } from 'lucide-react';
import { Badge } from './Badge';
import styles from './NameRow.module.css';

export interface NameRowProps {
  oldName: string;
  newName: string;
  /** Editable: review names before renaming. Without it the row is a read-only preview. */
  onChange?: (name: string) => void;
  duplicate?: boolean;
  /** A new name is on its way: the name shows a skeleton bar. */
  loading?: boolean;
  /** Lit up because the same layer is hovered on the canvas or in the Layer panel. */
  highlighted?: boolean;
  /** Pointer enters (true) or leaves (false): the host lights up the layer. */
  onHover?: (hovered: boolean) => void;
}

/** Fiora/Name row — old name → new name. */
export function NameRow({
  oldName,
  newName,
  onChange,
  duplicate,
  loading,
  highlighted,
  onHover,
}: NameRowProps) {
  return (
    <div
      className={styles.root}
      data-editable={onChange ? '' : undefined}
      data-highlighted={highlighted || undefined}
      onPointerEnter={() => onHover?.(true)}
      onPointerLeave={() => onHover?.(false)}
    >
      <span className={styles.old} title={oldName}>
        {oldName}
      </span>
      <ArrowRight size={14} className={styles.arrow} aria-hidden='true' />
      {loading ? (
        <span className={styles.skeleton} role='status' aria-label='Generating a name' />
      ) : onChange ? (
        <input
          className={styles.input}
          aria-label={`New name for ${oldName}`}
          value={newName}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : (
        <span className={styles.new}>{newName}</span>
      )}
      {duplicate && !loading && <Badge tone='warning'>Duplicate</Badge>}
    </div>
  );
}
