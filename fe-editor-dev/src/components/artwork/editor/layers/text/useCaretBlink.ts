'use client';

import { useEffect, useState } from 'react';

const BLINK_INTERVAL_MS = 530;

/** Blinking visibility state shared by rect and arc caret components. */
export function useCaretBlink(): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const id = setInterval(() => setVisible((value) => !value), BLINK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return visible;
}
