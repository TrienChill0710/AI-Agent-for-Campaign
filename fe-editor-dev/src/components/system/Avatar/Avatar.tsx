'use client';

import { useState, type ReactNode } from 'react';
import Image, { type ImageProps } from 'next/image';
import { User } from 'lucide-react';
import styles from '@/styles/system/Avatar.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  fallback?: ReactNode;
  className?: string;
  imgProps?: Omit<ImageProps, 'src' | 'alt' | 'width' | 'height' | 'fill'>;
}

// ── Helpers ────────────────────────────────────────────────────────────
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const ICON_SIZES: Record<AvatarSize, number> = { sm: 14, md: 18, lg: 24 };
const AVATAR_DIMS: Record<AvatarSize, number> = { sm: 28, md: 36, lg: 48 };

// ── Avatar ─────────────────────────────────────────────────────────────
export default function Avatar({
  src,
  alt,
  name,
  size = 'md',
  fallback,
  className,
  imgProps,
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const showImage = src && !imgError;

  return (
    <span
      className={[styles.root, styles[size], className].filter(Boolean).join(' ')}
      role='img'
      aria-label={alt || name || 'avatar'}
    >
      {showImage ? (
        <Image
          {...imgProps}
          src={src}
          alt={alt || name || ''}
          width={AVATAR_DIMS[size]}
          height={AVATAR_DIMS[size]}
          className={styles.image}
          onError={() => setImgError(true)}
        />
      ) : (
        <span className={styles.fallback}>
          {fallback ?? (name ? getInitials(name) : <User size={ICON_SIZES[size]} />)}
        </span>
      )}
    </span>
  );
}

// ── Avatar Group ───────────────────────────────────────────────────────
export interface AvatarGroupProps {
  children: ReactNode;
  max?: number;
  size?: AvatarSize;
  className?: string;
}

export function AvatarGroup({ children, max, size = 'md', className }: AvatarGroupProps) {
  const childArray = Array.isArray(children) ? children : [children];
  const visible = max ? childArray.slice(0, max) : childArray;
  const remaining = max ? childArray.length - max : 0;

  return (
    <div className={[styles.group, className].filter(Boolean).join(' ')}>
      {visible}
      {remaining > 0 && (
        <span className={[styles.root, styles[size], styles.counter].filter(Boolean).join(' ')}>
          <span className={styles.fallback}>+{remaining}</span>
        </span>
      )}
    </div>
  );
}
