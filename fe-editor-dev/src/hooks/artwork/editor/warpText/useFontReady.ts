import { useEffect, useState } from 'react';

export function useFontReady(fontFamily: string, fontSize = 16): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') {
      setReady(true);
      return;
    }
    setReady(false);
    let cancelled = false;

    const load = async () => {
      try {
        if ('fonts' in document) {
          await document.fonts.load(`${fontSize}px "${fontFamily}"`);
          await document.fonts.ready;
        }
      } catch {
        // ignore
      }
      if (!cancelled) setReady(true);
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [fontFamily, fontSize]);

  return ready;
}
