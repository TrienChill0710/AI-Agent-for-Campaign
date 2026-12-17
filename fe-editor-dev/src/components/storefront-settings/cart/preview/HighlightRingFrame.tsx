'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import styles from '@/styles/storefront-settings/cart-preview.module.css';
import productStyles from '@/styles/storefront-settings/preview-product.module.css';

export interface HighlightRingFrameProps {
  isHighlighted: boolean;
  /** Per-button geometry: ring radius, and the inset that cancels the frame. */
  className?: string;
  children: ReactNode;
}

/** Nearest ancestor that scrolls on its own (`auto` / `scroll`, not `hidden`). */
function findScrollParent(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node;
    }
  }
  return null;
}

/**
 * Wraps a preview button in the Product page's rotating gradient ring
 * (`highlightRing`), shown while the sidebar control governing it is hovered.
 *
 * The frame is always rendered with a transparent 2px border, so turning the
 * ring on only repaints — the button never remounts or moves (same pattern as
 * `PreviewCtaButton`). A ring scrolled out of view would be no cue at all (the
 * editor's Save sits under a long form), so lighting it brings it into its own
 * scroll box — only that box, never the page or the clipped preview stage.
 */
export default function HighlightRingFrame({
  isHighlighted,
  className,
  children,
}: HighlightRingFrameProps) {
  const frameRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!isHighlighted || !frame) return;
    const scroller = findScrollParent(frame);
    if (!scroller) return;

    const frameBox = frame.getBoundingClientRect();
    const scrollerBox = scroller.getBoundingClientRect();
    if (frameBox.bottom > scrollerBox.bottom) {
      scroller.scrollBy({ top: frameBox.bottom - scrollerBox.bottom, behavior: 'smooth' });
    } else if (frameBox.top < scrollerBox.top) {
      scroller.scrollBy({ top: frameBox.top - scrollerBox.top, behavior: 'smooth' });
    }
  }, [isHighlighted]);

  return (
    <span
      ref={frameRef}
      className={[styles.ringFrame, className, isHighlighted && productStyles.highlightRing]
        .filter(Boolean)
        .join(' ')}
      data-highlighted={isHighlighted ? 'true' : undefined}
    >
      {children}
    </span>
  );
}
