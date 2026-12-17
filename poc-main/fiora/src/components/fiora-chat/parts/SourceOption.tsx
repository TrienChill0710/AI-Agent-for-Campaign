/* biome-ignore-all lint/performance/noImgElement: source thumbnails are preview assets */
'use client';

import { Upload } from 'lucide-react';
import styles from './SourceOption.module.css';

export interface SourceOptionProps {
  name: string;
  meta: string;
  thumbUrl?: string;
  /** Radio group name. */
  group: string;
  selected?: boolean;
  /** Can't be used; `meta` says why. */
  disabled?: boolean;
  onSelect?: () => void;
}

/** Fiora/Source option — a source image with a thumbnail. Never pre-selected. */
export function SourceOption({
  name,
  meta,
  thumbUrl,
  group,
  selected,
  disabled,
  onSelect,
}: SourceOptionProps) {
  return (
    <label
      className={styles.root}
      data-selected={selected || undefined}
      data-disabled={disabled || undefined}
    >
      <input
        type='radio'
        className={styles.input}
        name={group}
        checked={!!selected}
        disabled={disabled}
        onChange={() => onSelect?.()}
      />
      <span className={styles.radio} aria-hidden='true' />
      <span className={styles.thumb}>{thumbUrl && <img src={thumbUrl} alt='' />}</span>
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>{meta}</span>
      </span>
    </label>
  );
}

/** Fiora/Source option · Upload — opens the file picker. */
export function SourceUpload({
  label = 'Upload artwork',
  meta = 'PNG, JPG or WEBP',
  onFiles,
}: {
  label?: string;
  meta?: string;
  onFiles?: (files: FileList) => void;
}) {
  return (
    <label className={styles.root} data-upload=''>
      <input
        type='file'
        accept='image/png,image/jpeg,image/webp'
        className={styles.input}
        onChange={(event) => event.currentTarget.files && onFiles?.(event.currentTarget.files)}
      />
      <span className={styles.radio} aria-hidden='true' data-hidden='' />
      <span className={styles.thumb} data-icon=''>
        <Upload size={16} />
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{label}</span>
        <span className={styles.meta}>{meta}</span>
      </span>
    </label>
  );
}
