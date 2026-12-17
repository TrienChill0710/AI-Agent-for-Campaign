import { useEffect, useMemo, useRef, useState } from 'react';

interface UseCanvasViewportParams {
  width: number;
  height: number;
}

export function useCanvasViewport({ width, height }: UseCanvasViewportParams) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageBleedRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width, height });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const applySize = (nextWidth: number, nextHeight: number) => {
      if (nextWidth > 0 && nextHeight > 0) {
        setContainerSize((prev) =>
          prev.width === nextWidth && prev.height === nextHeight
            ? prev
            : { width: nextWidth, height: nextHeight },
        );
      }
    };

    applySize(container.clientWidth, container.clientHeight);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) applySize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  const ANCHOR_PAD = 96;
  const scale = Math.min(containerSize.width / width, containerSize.height / height);

  const dimensions = useMemo(
    () => ({
      stageWidth: width * scale + ANCHOR_PAD * 2,
      stageHeight: height * scale + ANCHOR_PAD * 2,
    }),
    [width, height, scale],
  );

  return {
    containerRef,
    stageBleedRef,
    containerSize,
    scale,
    anchorPad: ANCHOR_PAD,
    ...dimensions,
  };
}
