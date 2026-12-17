'use client';

import clsx from 'clsx';
import type { CSSProperties, JSX, ReactNode } from 'react';

type TextSize =
  | '10'
  | '12'
  | '14'
  | '16'
  | '18'
  | '20'
  | '24'
  | '30'
  | '36'
  | '48'
  | '60'
  | '72'
  | '96'
  | '128';
type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';
type TextColor =
  | 'foreground'
  | 'muted'
  | 'subtle'
  | 'primary'
  | 'primary-strong'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'disabled'
  | 'inverse'
  | 'inherit';

interface TextProps {
  children: ReactNode;
  /**
   * Font size in px. Maps to `t{size}-{weight}` utility class (see typography.css).
   *
   * Available combinations (others are no-op):
   * - `10`: `regular | medium | bold`
   * - `12`: `regular | medium | semibold | bold` (+ `mono` flag for `regular`)
   * - `14 | 16 | 18 | 20 | 24`: all 4 weights
   * - `30 | 36 | 48 | 60 | 72 | 96 | 128`: `semibold | bold`
   */
  size?: TextSize;
  weight?: TextWeight;
  /** Maps to `--content-*` token. `inherit` keeps parent color. */
  color?: TextColor;
  as?: keyof JSX.IntrinsicElements;
  /** Use DM Mono variant. Only valid for `size="12" weight="regular"`. */
  mono?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Useful for `aria-labelledby` / `aria-describedby` associations. */
  id?: string;
}

const colorClass: Record<TextColor, string> = {
  foreground: 'text-(--content-neutral-strong)',
  muted: 'text-(--content-neutral-medium)',
  subtle: 'text-(--content-neutral-light)',
  primary: 'text-(--content-primary-default)',
  'primary-strong': 'text-(--content-primary-strong)',
  success: 'text-(--content-success-default)',
  info: 'text-(--content-info-default)',
  warning: 'text-(--content-warning-default)',
  danger: 'text-(--content-danger-default)',
  disabled: 'text-(--content-others-disable)',
  inverse: 'text-(--content-others-inverse)',
  inherit: '',
};

export default function Text({
  children,
  size = '14',
  weight = 'regular',
  color = 'foreground',
  as: Component = 'span',
  mono = false,
  className,
  style,
  id,
}: TextProps) {
  const font =
    mono && size === '12' && weight === 'regular' ? 't12-regular-mono' : `t${size}-${weight}`;

  return (
    <Component className={clsx(font, colorClass[color], className)} style={style} id={id}>
      {children}
    </Component>
  );
}
