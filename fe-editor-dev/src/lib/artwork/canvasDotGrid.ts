import { ARTWORK_ZOOM_BASE_100 } from '@/constants/artworkEditor.constants';

export const CANVAS_DOT_BASE_STEP = 24;
const CANVAS_DOT_MIN_STEP = 18;
const CANVAS_DOT_MAX_STEP = 64;

export function resolveCanvasDotStep(zoom: number): number {
  let step = (CANVAS_DOT_BASE_STEP * zoom) / ARTWORK_ZOOM_BASE_100;
  if (!Number.isFinite(step) || step <= 0) return CANVAS_DOT_BASE_STEP;
  while (step < CANVAS_DOT_MIN_STEP) step *= 2;
  while (step > CANVAS_DOT_MAX_STEP) step /= 2;
  return step;
}
