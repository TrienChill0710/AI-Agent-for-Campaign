import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';

const easeOutCubic = (progress: number): number => 1 - (1 - progress) ** 3;

export function animateCameraTo(
  from: ArtworkLayoutCamera,
  to: ArtworkLayoutCamera,
  durationMs: number,
  onFrame: (camera: ArtworkLayoutCamera) => void,
  onDone?: () => void,
): () => void {
  let startedAt: number | null = null;
  let frame = 0;
  const step = (now: number) => {
    startedAt ??= now;
    const progress = Math.min(1, (now - startedAt) / durationMs);
    const k = easeOutCubic(progress);
    onFrame({
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k,
      zoom: from.zoom + (to.zoom - from.zoom) * k,
    });
    if (progress < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    onDone?.();
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
