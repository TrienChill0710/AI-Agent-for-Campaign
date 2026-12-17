import { describe, expect, it } from 'vitest';
import { ARTWORK_ZOOM_BASE_100 } from '@/constants/artworkEditor.constants';
import { CANVAS_DOT_BASE_STEP, resolveCanvasDotStep } from '@/lib/artwork/canvasDotGrid';

const zoomAt = (percent: number) => (percent / 100) * ARTWORK_ZOOM_BASE_100;

describe('resolveCanvasDotStep', () => {
  it('uses the base step at 100%', () => {
    expect(resolveCanvasDotStep(zoomAt(100))).toBeCloseTo(CANVAS_DOT_BASE_STEP);
  });

  it('scales with zoom inside the 18–64px window', () => {
    expect(resolveCanvasDotStep(zoomAt(200))).toBeCloseTo(48);
    expect(resolveCanvasDotStep(zoomAt(80))).toBeCloseTo(19.2);
  });

  it('halves the step once it grows past 64px', () => {
    expect(resolveCanvasDotStep(zoomAt(400))).toBeCloseTo(48);
    expect(resolveCanvasDotStep(zoomAt(4000))).toBeCloseTo(60);
  });

  it('doubles the step once it shrinks below 18px', () => {
    expect(resolveCanvasDotStep(zoomAt(50))).toBeCloseTo(24);
    expect(resolveCanvasDotStep(zoomAt(25))).toBeCloseTo(24);
  });

  it('always stays within the window', () => {
    for (let percent = 25; percent <= 4000; percent += 7) {
      const step = resolveCanvasDotStep(zoomAt(percent));
      expect(step).toBeGreaterThanOrEqual(18);
      expect(step).toBeLessThanOrEqual(64);
    }
  });

  it('falls back to the base step for invalid zoom', () => {
    expect(resolveCanvasDotStep(0)).toBe(CANVAS_DOT_BASE_STEP);
    expect(resolveCanvasDotStep(Number.NaN)).toBe(CANVAS_DOT_BASE_STEP);
  });
});
