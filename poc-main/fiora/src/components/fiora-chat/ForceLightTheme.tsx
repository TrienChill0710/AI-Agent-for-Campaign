'use client';

import { useEffect } from 'react';

/**
 * The Fiora chat pages follow Figma, which is light only. Pins the document to
 * the light token set while mounted and puts the app theme back on leave.
 * Runs as a passive effect so it lands after ThemeProvider's layout effect.
 */
export function ForceLightTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute('data-theme');
    const pin = () => {
      if (root.getAttribute('data-theme') !== 'light') root.setAttribute('data-theme', 'light');
    };
    pin();
    const observer = new MutationObserver(pin);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      observer.disconnect();
      if (previous) root.setAttribute('data-theme', previous);
    };
  }, []);
  return null;
}
