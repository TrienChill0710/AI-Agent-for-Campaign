import type { ReactNode } from 'react';
import styles from '@/styles/StorefrontSettings.module.css';

export interface CollapsibleSectionBodyProps {
  isExpanded: boolean;
  children: ReactNode;
}

/**
 * Animated body for a `CollapsibleSectionHeader` (and any nested disclosure,
 * e.g. a "Custom" segmented tab revealing an extra field).
 *
 * Stays mounted at all times — only its `grid-template-rows` track animates
 * between `0fr` and `1fr` — so a control inside never hard-unmounts mid-hover
 * and loses its `pointerleave`/`pointerout` the way a `{isExpanded && (...)}`
 * conditional would.
 */
export default function CollapsibleSectionBody({
  isExpanded,
  children,
}: CollapsibleSectionBodyProps) {
  return (
    <div
      inert={!isExpanded}
      aria-hidden={!isExpanded}
      data-expanded={isExpanded}
      className={styles.collapsibleBody}
      style={{ gridTemplateRows: isExpanded ? '1fr' : '0fr' }}
    >
      <div className={styles.collapsibleBodyInner}>{children}</div>
    </div>
  );
}
