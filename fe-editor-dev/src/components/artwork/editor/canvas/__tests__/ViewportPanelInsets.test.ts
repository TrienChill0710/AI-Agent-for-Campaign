import { describe, expect, it } from 'vitest';
import {
  computeViewportPanelInsets,
  SIDE_PANEL_ANCHOR_PROXIMITY,
} from '@/components/artwork/editor/canvas/ViewportBoundsContext';

const VIEWPORT_LEFT = 0;
const VIEWPORT_RIGHT = 1440;

/** Left tool rail: absolute left-4 top-20 w-17.5 → x ∈ [16, 86]. */
const LEFT_RAIL = { left: 16, right: 86, width: 70, height: 600 };
/** Right property panel: absolute right-4, panel-width-273 → x ∈ [1151, 1424]. */
const RIGHT_PANEL = { left: 1151, right: 1424, width: 273, height: 700 };
/** A centered modal: neither side-anchored. */
const CENTERED_MODAL = { left: 470, right: 970, width: 500, height: 400 };

describe('computeViewportPanelInsets', () => {
  it('returns zero insets when there are no panels', () => {
    expect(computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [])).toEqual({
      left: 0,
      right: 0,
    });
  });

  it('shrinks the left edge past a panel anchored to the left', () => {
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [LEFT_RAIL]);
    expect(insets.left).toBe(86);
    expect(insets.right).toBe(0);
  });

  it('shrinks the right edge past a panel anchored to the right', () => {
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [RIGHT_PANEL]);
    expect(insets.right).toBe(289);
    expect(insets.left).toBe(0);
  });

  it('ignores a centered element (modal / in-canvas textarea)', () => {
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [CENTERED_MODAL]);
    expect(insets).toEqual({ left: 0, right: 0 });
  });

  it('ignores zero-size elements (display: contents wrappers)', () => {
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [
      { left: 0, right: 0, width: 0, height: 0 },
    ]);
    expect(insets).toEqual({ left: 0, right: 0 });
  });

  it('takes the widest intrusion when several panels share a side', () => {
    const toolPanel = { left: 92, right: 392, width: 300, height: 700 };
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [
      LEFT_RAIL,
      toolPanel,
    ]);
    expect(insets.left).toBe(392);
  });

  it('does not count an element beyond the proximity threshold', () => {
    const offCenter = { left: 200, right: 500, width: 300, height: 400 };
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [offCenter]);
    expect(insets).toEqual({ left: 0, right: 0 });
  });

  it('respects a custom proximity threshold', () => {
    const offCenter = { left: 120, right: 420, width: 300, height: 400 };
    // With the default threshold (160) this panel does not count; a wider
    // threshold treats it as side-anchored.
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [offCenter], 200);
    expect(insets.left).toBe(420);
  });

  it('clamps a panel sticking out of the viewport to a non-negative inset', () => {
    const overflow = { left: -50, right: 30, width: 80, height: 300 };
    const insets = computeViewportPanelInsets(VIEWPORT_LEFT, VIEWPORT_RIGHT, [overflow]);
    expect(insets.left).toBe(30);
    expect(insets.right).toBe(0);
  });

  it('uses the documented proximity constant as default', () => {
    expect(SIDE_PANEL_ANCHOR_PROXIMITY).toBeGreaterThan(100);
    expect(SIDE_PANEL_ANCHOR_PROXIMITY).toBeLessThan(200);
  });
});
