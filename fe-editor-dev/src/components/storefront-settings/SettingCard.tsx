import type { ReactNode } from 'react';
import styles from '@/styles/StorefrontSettings.module.css';

export interface SettingCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Bordered card shell for a settings section.
 * Width is applied by the caller so the same shell works in either column.
 */
export default function SettingCard({ children, className }: SettingCardProps) {
  return (
    <section className={[styles.card, className].filter(Boolean).join(' ')}>{children}</section>
  );
}
