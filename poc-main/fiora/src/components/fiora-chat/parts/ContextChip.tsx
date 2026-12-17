/* biome-ignore-all lint/performance/noImgElement: chip thumbnails are local object URLs */
'use client';

import { CircleAlert, Frame, LoaderCircle, X } from 'lucide-react';
import type { AttachmentKind } from '../engine/types';
import styles from './ContextChip.module.css';
import { HoverTip } from './HoverTip';

export type ChipState = 'default' | 'uploading' | 'error';

export interface ContextChipProps {
  kind: AttachmentKind;
  label: string;
  state?: ChipState;
  thumbUrl?: string;
  /** Shown as a tooltip on an error chip. */
  errorReason?: string;
  /** Omit for a read-only chip (e.g. inside a sent message). */
  onRemove?: () => void;
  /** Force the hover look, for the component gallery. */
  forceHover?: boolean;
}

/**
 * Fiora/Context chip — a selected layer or an attached image. × appears on hover
 * and overlays the end of the chip, so the chip never grows.
 */
export function ContextChip({
  kind,
  label,
  state = 'default',
  thumbUrl,
  errorReason,
  onRemove,
  forceHover,
}: ContextChipProps) {
  const chip = (
    <span
      className={[
        styles.chip,
        kind === 'image' && styles.image,
        state === 'uploading' && styles.uploading,
        state === 'error' && styles.error,
        onRemove && styles.removable,
        forceHover && styles.hover,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.lead} aria-hidden='true'>
        {state === 'uploading' ? (
          <LoaderCircle size={12} className={styles.spinner} />
        ) : state === 'error' ? (
          <CircleAlert size={12} />
        ) : kind === 'layer' ? (
          <Frame size={12} />
        ) : (
          <img className={styles.thumb} src={thumbUrl} alt='' draggable={false} />
        )}
      </span>
      <span className={styles.label}>{label}</span>
      {onRemove && (
        <>
          <span className={styles.fade} aria-hidden='true' />
          <button
            type='button'
            className={styles.remove}
            aria-label={`Remove ${label}`}
            onClick={onRemove}
          >
            <X size={12} aria-hidden='true' />
          </button>
        </>
      )}
    </span>
  );

  if (state === 'error' && errorReason)
    return (
      <HoverTip content={errorReason} placement='bottom'>
        {chip}
      </HoverTip>
    );
  return chip;
}
