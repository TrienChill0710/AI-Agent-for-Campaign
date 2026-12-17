'use client';

import { motion } from 'motion/react';
import { type ReactNode, useId, useState } from 'react';
import styles from '@/styles/storefront-settings/personalize-chip-tooltip.module.css';
import tooltipStyles from '@/styles/system/Tooltip.module.css';

/** Matches `system/Tooltip`'s open delay, so both feel like one component. */
const OPEN_DELAY_MS = 300;

export interface PersonalizeChipTooltipProps {
  /** The bubble's copy. Already resolved and trimmed by the caller. */
  text: string;
  children: ReactNode;
}

/**
 * The custom tooltip a shopper reads when hovering a `Select type` swatch.
 *
 * Deliberately not `system/Tooltip`: that one wraps react-aria's
 * `TooltipTrigger`, which requires a *focusable* child and manages the
 * trigger's own focus ring. The chip it must annotate is a `<label>` holding a
 * visually hidden radio — the label itself is not focusable, so RAC would never
 * fire, and moving the trigger onto the radio would put the bubble on a 0×0
 * element rather than on the visible chip.
 *
 * So the hover is handled here on a plain wrapper, and only the bubble's
 * presentation is borrowed from `Tooltip.module.css` — the two stay visually
 * identical without this re-implementing RAC's focus management.
 *
 * Keyboard users are served by `aria-describedby` on the chip subtree, so the
 * text reaches assistive tech whether or not the bubble is painted.
 */
export default function PersonalizeChipTooltip({ text, children }: PersonalizeChipTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openTimer, setOpenTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const tooltipId = useId();

  /* Cleared on leave as well as on open, so a pointer that crosses the chip
     faster than the delay never opens a bubble behind the cursor. */
  const cancelPendingOpen = () => {
    if (openTimer) clearTimeout(openTimer);
    setOpenTimer(null);
  };

  return (
    /* `pointerEnter`/`Leave` rather than `mouseOver`/`Out`: the latter fire per
       descendant, so crossing the swatch image would close and reopen the
       bubble. */
    <span
      className={styles.root}
      onPointerEnter={() => {
        cancelPendingOpen();
        setOpenTimer(setTimeout(() => setIsOpen(true), OPEN_DELAY_MS));
      }}
      onPointerLeave={() => {
        cancelPendingOpen();
        setIsOpen(false);
      }}
      /* Focus moves into the hidden radio when a keyboard user arrows through
         the row, so the bubble follows them too. */
      onFocus={() => setIsOpen(true)}
      onBlur={() => {
        cancelPendingOpen();
        setIsOpen(false);
      }}
    >
      <span aria-describedby={tooltipId}>{children}</span>

      {isOpen && (
        <span
          id={tooltipId}
          role='tooltip'
          className={[styles.bubble, tooltipStyles.tooltip].join(' ')}
        >
          <motion.span
            className={tooltipStyles.content}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          >
            {text}
          </motion.span>
        </span>
      )}
    </span>
  );
}
