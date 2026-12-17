import type { ReactNode } from 'react';
import styles from './HoverTip.module.css';

/**
 * Small tooltip that fades in (120ms) above its trigger on hover or focus.
 * Used where the trigger is not a button (error chip) or is disabled (+ at 10 images).
 */
export function HoverTip({
  content,
  children,
  disabled,
  placement = 'top',
}: {
  content: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  placement?: 'top' | 'bottom';
}) {
  if (disabled) return <>{children}</>;
  return (
    <span className={styles.anchor}>
      {children}
      <span role='tooltip' className={`${styles.tip} ${styles[placement]}`}>
        {content}
      </span>
    </span>
  );
}
