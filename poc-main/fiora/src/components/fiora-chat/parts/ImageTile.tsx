/* biome-ignore-all lint/performance/noImgElement: reference thumbnails are preview assets */
'use client';

import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './ImageTile.module.css';

export interface ImageTileProps {
  status: 'loading' | 'loaded' | 'failed';
  src?: string;
  alt?: string;
}

/** Fiora/Image tile — a design reference, loading in place. */
export function ImageTile({ status, src, alt = '' }: ImageTileProps) {
  return (
    <div className={styles.tile} data-status={status}>
      {status !== 'loaded' && (
        <span className={styles.sr}>{status === 'loading' ? 'Loading image' : 'Image failed'}</span>
      )}
      {status === 'loaded' && src && <img src={src} alt={alt} width={144} height={180} />}
      {status === 'failed' && <CircleAlert size={16} aria-hidden='true' />}
    </div>
  );
}

export interface TileGridProps {
  label: string;
  children: ReactNode;
}

/** Two columns of reference images, the Fiora reply grid. */
export function TileGrid({ label, children }: TileGridProps) {
  return (
    <fieldset className={styles.grid} aria-label={label}>
      {children}
    </fieldset>
  );
}
