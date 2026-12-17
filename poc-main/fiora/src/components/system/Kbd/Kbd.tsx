'use client';

import type { ReactNode } from 'react';
import styles from '@/styles/system/Kbd.module.css';

// ── Key symbol map ─────────────────────────────────────────────────────
const KEY_MAP: Record<string, string> = {
  command: '⌘',
  cmd: '⌘',
  ctrl: '⌃',
  control: '⌃',
  option: '⌥',
  alt: '⌥',
  shift: '⇧',
  enter: '↵',
  delete: '⌫',
  backspace: '⌫',
  escape: '⎋',
  esc: '⎋',
  tab: '⇥',
  capslock: '⇪',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  pageup: '⇞',
  pagedown: '⇟',
  home: '↖',
  end: '↘',
  space: '␣',
  fn: 'fn',
  win: '⊞',
};

// ── Types ──────────────────────────────────────────────────────────────
export interface KbdProps {
  /** Array of key names or symbols to display */
  keys?: string[];
  /** Optional text label after the keys */
  children?: ReactNode;
  className?: string;
}

// ── Component ──────────────────────────────────────────────────────────
export default function Kbd({ keys, children, className }: KbdProps) {
  return (
    <kbd className={[styles.root, className].filter(Boolean).join(' ')}>
      {keys?.map((key, i) => (
        <span key={i} className={styles.key}>
          {KEY_MAP[key.toLowerCase()] ?? key}
        </span>
      ))}
      {children && <span className={styles.content}>{children}</span>}
    </kbd>
  );
}
