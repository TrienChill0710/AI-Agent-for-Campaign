import { type FocusEvent, useEffect, useRef } from 'react';

const EDGE_FOCUS_WINDOW_MS = 1500;

type Side = 'left' | 'right';

export function useEdgeArrowFocus(atStart: boolean, atEnd: boolean, restoreFocus: () => void) {
  const focusedEdgeRef = useRef<{ side: Side; lostAt: number } | null>(null);
  const restoreRef = useRef(restoreFocus);
  restoreRef.current = restoreFocus;

  useEffect(() => {
    const edge = focusedEdgeRef.current;
    if (!edge || document.activeElement !== document.body) return;
    const isInactive = edge.side === 'left' ? atStart : atEnd;
    if (isInactive && performance.now() - edge.lostAt < EDGE_FOCUS_WINDOW_MS) {
      focusedEdgeRef.current = null;
      restoreRef.current();
    }
  }, [atStart, atEnd]);

  return (side: Side) => ({
    onFocus: () => {
      focusedEdgeRef.current = { side, lostAt: Number.POSITIVE_INFINITY };
    },
    onBlur: (event: FocusEvent) => {
      if (event.relatedTarget) {
        focusedEdgeRef.current = null;
        return;
      }
      if (focusedEdgeRef.current) focusedEdgeRef.current.lostAt = performance.now();
      if ((event.target as HTMLButtonElement).disabled) {
        focusedEdgeRef.current = null;
        restoreRef.current();
      }
    },
  });
}
