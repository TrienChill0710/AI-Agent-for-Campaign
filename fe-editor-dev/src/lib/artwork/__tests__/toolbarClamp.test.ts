import { describe, expect, it } from 'vitest';
import { clampToolbarToViewport, TOOLBAR_VIEWPORT_MARGIN } from '@/lib/artwork/toolbarClamp';

const VIEWPORT = { left: 0, top: 0, width: 1200, height: 800 };

/** Zero-margin helper so tests reason purely about the anchor math. */
function clamp(opts: {
  left: number;
  top: number;
  mode?: 'shell' | 'selection';
  width?: number;
  height?: number;
  zoom?: number;
  dragX?: number;
  dragY?: number;
  viewport?: typeof VIEWPORT | null;
  margin?: { top?: number; right?: number; bottom?: number; left?: number };
  selection?: { left: number; top: number; width: number; height: number };
  flipGap?: number;
}) {
  return clampToolbarToViewport({
    left: opts.left,
    top: opts.top,
    mode: opts.mode ?? 'shell',
    width: opts.width ?? 300,
    height: opts.height ?? 48,
    zoom: opts.zoom ?? 1,
    dragX: opts.dragX,
    dragY: opts.dragY,
    viewport: opts.viewport === undefined ? VIEWPORT : opts.viewport,
    margin: opts.margin ?? { top: 0, right: 0, bottom: 0, left: 0 },
    selection: opts.selection,
    flipGap: opts.flipGap,
  });
}

describe('clampToolbarToViewport', () => {
  it('keeps an in-viewport anchor unchanged', () => {
    expect(clamp({ left: 600, top: 200 })).toEqual({ left: 600, top: 200 });
  });

  it('clamps a shell toolbar flush to the right edge when the anchor is beyond it', () => {
    // visual box starts at 1400 - 150 = 1250, right edge at 1550 > 1200
    const result = clamp({ left: 1400, top: 200 });
    // visual left clamped to 1200 - 300 = 900 → left = 900 + 150 = 1050
    expect(result.left).toBe(1050);
    expect(result.top).toBe(200);
  });

  it('clamps a shell toolbar flush to the left edge when the anchor is beyond it', () => {
    // visual box ends at -100 + 300 = 200 > 0? no: left = -100 → box [-250, 50)
    const result = clamp({ left: -100, top: 200 });
    // visual left clamped to 0 → left = 0 + 150 = 150
    expect(result.left).toBe(150);
    expect(result.top).toBe(200);
  });

  it('clamps a shell toolbar above the top edge', () => {
    // visualTop = 10 - 48 = -38 → clamped to 0 → top = 0 + 48 = 48
    const result = clamp({ left: 600, top: 10 });
    expect(result.left).toBe(600);
    expect(result.top).toBe(48);
  });

  it('clamps a shell toolbar above the bottom edge', () => {
    // visualTop = 860 - 48 = 812 → max = 800 - 48 = 752 → top = 752 + 48 = 800
    const result = clamp({ left: 600, top: 860 });
    expect(result.left).toBe(600);
    expect(result.top).toBe(800);
  });

  it('uses the visual top for selection mode (no translateY(-100%))', () => {
    // selection toolbar box top == anchor top: 200 stays inside
    expect(clamp({ left: 1400, top: 200, mode: 'selection' }).left).toBe(1050);
    // top clamps so the box bottom stays inside: 900 → 800 - 48 = 752
    expect(clamp({ left: 600, top: 900, mode: 'selection' }).top).toBe(752);
    // top is unchanged when the box stays clamped-free inside the viewport
    expect(clamp({ left: 600, top: 10, mode: 'selection' }).top).toBe(10);
  });

  it('folds the drag delta (scaled by zoom) into the clamp', () => {
    // zoom=2, dragX=50 board px → +100 screen px. Anchor 1100 → visual left
    // 1100 - 150 + 100 = 1050 > 900 → clamped to 900 → left = 900 + 150 - 100 = 950
    const result = clamp({ left: 1100, top: 200, zoom: 2, dragX: 50 });
    expect(result.left).toBe(950);
    expect(result.top).toBe(200);
  });

  it('respects the chrome-safe default margin', () => {
    const result = clampToolbarToViewport({
      left: 600,
      top: 800,
      mode: 'shell',
      width: 300,
      height: 48,
      zoom: 1,
      viewport: VIEWPORT,
    });
    // Visual top 800 - 48 = 752 → clamped to 800 - 172 - 48 = 580
    // → anchor top = 580 + 48 = 628 = viewport height - bottom margin.
    expect(result.top).toBe(VIEWPORT.height - TOOLBAR_VIEWPORT_MARGIN.bottom);
  });

  it('no-ops while the element size is unknown (first paint)', () => {
    expect(clamp({ left: 1400, top: 200, width: 0, height: 0 })).toEqual({ left: 1400, top: 200 });
  });

  it('no-ops when the viewport is unavailable', () => {
    expect(clamp({ left: 1400, top: 200, viewport: null })).toEqual({ left: 1400, top: 200 });
  });

  it('centers a degenerate toolbar wider than the viewport instead of crashing', () => {
    const result = clamp({ left: 600, top: 200, width: 2000 });
    expect(Number.isFinite(result.left)).toBe(true);
    expect(result.left).toBe(600);
  });
});

describe('clampToolbarToViewport flip-below', () => {
  // Selection spanning x 200-600, y 0-200 — its top is flush against the
  // viewport top, the exact case where an above toolbar would cover the layer.
  const selection = { left: 200, top: 0, width: 400, height: 200 };

  it('keeps the above placement when it does not cover the selection', () => {
    // Selection y 300-500: the box at [12, 60] is far above it.
    const result = clamp({
      left: 400,
      top: 60,
      selection: { left: 200, top: 300, width: 400, height: 200 },
      flipGap: 24,
    });
    expect(result).toEqual({ left: 400, top: 60 });
  });

  it('flips a shell toolbar below the selection when above would cover it', () => {
    // Above box [250, 12, 300, 48] overlaps the selection → flip under it:
    // centered on sel center x=400, top = 200 + 24 = 224 (visual), anchor
    // top = 224 + 48 (shell translateY(-100%)).
    const result = clamp({ left: 400, top: 60, selection, flipGap: 24 });
    expect(result).toEqual({ left: 400, top: 272 });
  });

  it('flips a selection-mode toolbar below the selection (no translateY)', () => {
    // visualTop == anchor top for selection mode → anchor top = 224.
    const result = clamp({
      left: 400,
      top: 60,
      mode: 'selection',
      selection,
      flipGap: 24,
    });
    expect(result).toEqual({ left: 400, top: 224 });
  });

  it('clamps the flipped toolbar horizontally when the selection hugs an edge', () => {
    const edgeSelection = { left: 1000, top: 0, width: 200, height: 200 };
    const result = clamp({ left: 1100, top: 60, selection: edgeSelection, flipGap: 24 });
    // belowLeft = clamp(1100 - 150 = 950, 0, 900) = 900 → anchor left = 900 + 150 = 1050
    expect(result).toEqual({ left: 1050, top: 272 });
  });

  it('falls back to the above placement when below also covers the selection', () => {
    // Selection fills the viewport height (0-900): neither slot is clear.
    const tallSelection = { left: 200, top: 0, width: 400, height: 900 };
    const result = clamp({ left: 400, top: 60, selection: tallSelection, flipGap: 24 });
    expect(result).toEqual({ left: 400, top: 60 });
  });

  it('folds the drag delta into both the intersection check and the flip slot', () => {
    // zoom=2, dragX=100 board px → +200 screen px. Post-drag box
    // [450, 12, 300, 48] overlaps the post-drag selection [400, 0, 400, 200]
    // → flip. Sel center x = 600 → belowLeft = 450; anchor left = 450 + 150 - 200.
    const result = clamp({ left: 200, top: 60, zoom: 2, dragX: 100, selection, flipGap: 24 });
    expect(result).toEqual({ left: 400, top: 272 });
  });
});
