'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import styles from '@/components/artwork/artwork.module.css';

const HIGHLIGHT_DURATION_MS = 1600;
const PENDING_TIMEOUT_MS = 10_000;

interface PendingHighlight {
  keys: string[];
  expiresAt: number;
}

export function useDuplicateHighlight(containerRef: RefObject<HTMLElement | null>) {
  const [pending, setPending] = useState<PendingHighlight | null>(null);

  useEffect(() => {
    if (!pending) return;

    if (Date.now() > pending.expiresAt) {
      setPending(null);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const elements = pending.keys
      .map((key) => container.querySelector<HTMLElement>(`[data-item-key="${CSS.escape(key)}"]`))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    setPending(null);
    elements[0].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    for (const element of elements) {
      element.classList.add(styles.cardDuplicateHighlight);
    }
    window.setTimeout(() => {
      for (const element of elements) {
        element.classList.remove(styles.cardDuplicateHighlight);
      }
    }, HIGHLIGHT_DURATION_MS);
  });

  const highlightItems = useCallback((keys: string[]) => {
    if (keys.length === 0) return;
    setPending({ keys, expiresAt: Date.now() + PENDING_TIMEOUT_MS });
  }, []);

  return { highlightItems };
}
