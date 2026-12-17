import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function useDelayedHover(delay = 300) {
  const [isHovered, setIsHovered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const cancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setIsHovered(false);
  }, []);

  const hoverProps = useMemo(
    () => ({
      onPointerEnter: () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setIsHovered(true), delay);
      },
      onPointerLeave: cancel,
      onPointerDown: cancel,
    }),
    [delay, cancel],
  );

  return { isHovered, hoverProps, cancel };
}
