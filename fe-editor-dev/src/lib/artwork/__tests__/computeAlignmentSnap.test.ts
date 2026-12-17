import { describe, expect, it } from 'vitest';
import {
  computeAlignmentSnap,
  computeLayerSnap,
  getLayoutBounds,
  getDragBounds,
  SNAP_DOC_MAX,
  SNAP_DOC_MIN,
  SNAP_SCREEN_PX,
  SNAP_SCREEN_RELEASE_PX,
  SNAP_THRESHOLD,
  snapThresholdForZoom,
  type SnapHeldState,
} from '@makeit-pod/core/shared/geometry/snap';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

function layout(id: string, x: number, y: number, w = 200, h = 200): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: x,
    yCoordinate: y,
    width: w,
    height: h,
    zCoordinate: 0,
    hidden: false,
    locked: false,
    background: {
      mode: 'transparent',
      customColorHex: '#000',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#fff', opacity: 100 },
        end: { color: '#000', opacity: 100 },
      },
    },
  };
}

describe('getLayoutBounds', () => {
  it('computes edges and center from a layout', () => {
    const b = getLayoutBounds(layout('a', 100, 50, 200, 100));
    expect(b).toEqual({
      left: 100,
      top: 50,
      right: 300,
      bottom: 150,
      centerX: 200,
      centerY: 100,
    });
  });
});

describe('getDragBounds', () => {
  it('computes edges and center from raw drag coords', () => {
    const b = getDragBounds(10, 20, 100, 50);
    expect(b).toEqual({
      left: 10,
      top: 20,
      right: 110,
      bottom: 70,
      centerX: 60,
      centerY: 45,
    });
  });
});

describe('computeAlignmentSnap', () => {
  it('snaps left edge to another layout left edge within threshold', () => {
    const others = [layout('ref', 300, 100)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 298,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(300);
    expect(r.y).toBe(500);
    expect(r.guides).toHaveLength(1);
    expect(r.guides[0].orientation).toBe('v');
    expect(r.guides[0].position).toBe(300);
  });

  it('snaps center-X to another layout center-X', () => {
    const ref = layout('ref', 200, 100, 200, 200);
    const others = [ref];
    // drag center = 500 + 100 = 600; ref center = 300 → 300 away, no snap
    // drag left = 200 → ref left = 200 → snap
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 200,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(200);
    expect(r.guides.some((g) => g.orientation === 'v' && g.position === 200)).toBe(true);
  });

  it('does not snap when distance exceeds threshold', () => {
    const others = [layout('ref', 500, 500)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 100,
      dragY: 100,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(100);
    expect(r.y).toBe(100);
    expect(r.guides).toHaveLength(0);
  });

  it('snaps both X and Y when aligning corner', () => {
    const others = [layout('ref', 300, 400)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 299,
      dragY: 399,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(300);
    expect(r.y).toBe(400);
    expect(r.guides).toHaveLength(2);
  });

  it('ignores hidden layouts as references', () => {
    const hidden = layout('hidden', 300, 400);
    hidden.hidden = true;
    const others = [hidden];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 299,
      dragY: 399,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(299);
    expect(r.y).toBe(399);
    expect(r.guides).toHaveLength(0);
  });

  it('ignores the dragged layout itself from references', () => {
    const drag = layout('drag', 300, 400);
    const others = [drag, layout('ref', 800, 800)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 299,
      dragY: 399,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    // 'drag' filtered out, only 'ref' at 800 remains → no snap
    expect(r.x).toBe(299);
    expect(r.y).toBe(399);
    expect(r.guides).toHaveLength(0);
  });

  it('computes spacing guides for 3 equally-spaced layouts horizontally', () => {
    // Three 100-wide layouts: ref1 at x=0, ref2 at x=150, drag at x=300
    // gaps: 150-100=50, 300-250=50 → equal
    const others = [layout('ref1', 0, 0, 100, 100), layout('ref2', 150, 0, 100, 100)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 300,
      dragY: 0,
      dragWidth: 100,
      dragHeight: 100,
      others,
    });
    expect(r.spacingGuides.length).toBeGreaterThanOrEqual(2);
    const values = r.spacingGuides.map((s) => s.value);
    expect(values).toContain(50);
  });

  it('guide line extent covers all involved bounds', () => {
    const others = [layout('ref', 300, 100, 200, 200)];
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 299,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    const vGuide = r.guides.find((g) => g.orientation === 'v');
    expect(vGuide).toBeDefined();
    // drag top=500, ref top=100, drag bottom=700, ref bottom=300
    expect(vGuide?.start).toBe(100);
    expect(vGuide?.end).toBe(700);
  });

  it('respects custom threshold', () => {
    const others = [layout('ref', 300, 400)];
    // distance = 10 > default(8) but <= custom(15)
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 290,
      dragY: 400,
      dragWidth: 200,
      dragHeight: 200,
      others,
      threshold: 15,
    });
    expect(r.x).toBe(300);
  });

  it('SNAP_THRESHOLD is the 100%-zoom document band for the screen capture distance', () => {
    expect(snapThresholdForZoom(1)).toBe(SNAP_SCREEN_PX);
    expect(SNAP_THRESHOLD).toBe(SNAP_SCREEN_PX);
  });

  it('converts screen-space snap distances to document space by zoom and clamps', () => {
    // 100% zoom → the screen band is the document band.
    expect(snapThresholdForZoom(1)).toBe(4.8);
    // Zoomed out on a 4500px artwork (fit ≈ 0.25) → the band grows in document px
    // so the on-screen feel stays identical.
    expect(snapThresholdForZoom(0.25)).toBeCloseTo(19.2);
    expect(snapThresholdForZoom(0.25, SNAP_SCREEN_RELEASE_PX)).toBeCloseTo(28.8);
    // Zoomed in at 400% → the band shrinks to keep the same on-screen feel.
    expect(snapThresholdForZoom(4)).toBeCloseTo(1.2);
    expect(snapThresholdForZoom(4, SNAP_SCREEN_RELEASE_PX)).toBeCloseTo(1.8);
    // At the minimum legal zoom the clamp must NOT bind — the band stays
    // screen-constant (4.8/0.025 = 192 doc px) across the whole editor zoom range.
    expect(snapThresholdForZoom(0.025)).toBeCloseTo(192);
    expect(snapThresholdForZoom(0.025, SNAP_SCREEN_RELEASE_PX)).toBeCloseTo(288);
    // Extreme zooms are clamped so the band never degenerates.
    expect(snapThresholdForZoom(0.001)).toBe(SNAP_DOC_MAX);
    expect(snapThresholdForZoom(1000)).toBe(SNAP_DOC_MIN);
  });

  it('holds the element on its guide within the release band (hysteresis)', () => {
    const others = [layout('ref', 300, 100)];
    // First tick: captured at dist 4 (< capture 8).
    let r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 296,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
    });
    expect(r.x).toBe(300);

    const held: SnapHeldState = {
      x: { origin: 300, guidePosition: 300 },
      y: null,
    };
    // Pointer moved 9px past the guide: outside capture (8) but inside release (12) — still held.
    r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 309,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
      held,
      releaseThreshold: 12,
    });
    expect(r.x).toBe(300);
    expect(r.guides.some((g) => g.orientation === 'v' && g.position === 300)).toBe(true);
  });

  it('releases the element once the pointer escapes the release band', () => {
    const held: SnapHeldState = {
      x: { origin: 300, guidePosition: 300 },
      y: null,
    };
    // Pointer 13px past the guide: beyond release (12) → falls back to the raw position.
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 313,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others: [layout('ref', 300, 100)],
      held,
      releaseThreshold: 12,
    });
    expect(r.x).toBe(313);
    expect(r.guides).toHaveLength(0);
  });

  it('releases a held axis independently of the other axis', () => {
    const other = layout('ref', 300, 400);
    const held: SnapHeldState = {
      x: null,
      y: { origin: 400, guidePosition: 400 },
    };
    // X is free (capture band only), Y is still held at dist 6 ≤ release 7.2.
    const r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 296,
      dragY: 406,
      dragWidth: 200,
      dragHeight: 200,
      others: [other],
      held,
      releaseThreshold: SNAP_SCREEN_RELEASE_PX,
    });
    expect(r.x).toBe(300); // X captured fresh at dist 4 ≤ capture 4.8
    expect(r.y).toBe(400); // Y held
    expect(r.guides).toHaveLength(2);
  });

  it('stays held exactly at the release boundary and captures exactly at the capture boundary', () => {
    const others = [layout('ref', 300, 100)];
    // dist == 7 (release boundary, `<=`) → still held.
    const held: SnapHeldState = { x: { origin: 300, guidePosition: 300 }, y: null };
    let r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 307,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
      held,
      threshold: 5,
      releaseThreshold: 7,
    });
    expect(r.x).toBe(300);
    // dist == 5 (capture boundary) → fresh capture still engages.
    r = computeAlignmentSnap({
      dragId: 'drag',
      dragX: 305,
      dragY: 500,
      dragWidth: 200,
      dragHeight: 200,
      others,
      threshold: 5,
    });
    expect(r.x).toBe(300);
  });
});

// ─── Layer snap tests ────────────────────────────────────────────────────────

function textLayer(id: string, x: number, y: number, _w = 100, _h = 50): SelectableArtworkLayer {
  return createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id,
    x,
    y,
    zCoordinate: 0,
    warp: { type: 'none', payload: null },
  }) as SelectableArtworkLayer;
}

describe('computeLayerSnap', () => {
  const board = layout('board', 500, 300, 400, 400);

  it('snaps layer to board left edge (x=0 → world 500)', () => {
    const drag = textLayer('drag', 2, 100, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 2,
      dragY: 100,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    expect(r.x).toBe(0);
    expect(r.guides).toHaveLength(1);
    expect(r.guides[0].position).toBe(500);
  });

  it('snaps layer to board center-X (world 700)', () => {
    const drag = textLayer('drag', 156, 10, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 156,
      dragY: 10,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    // board center = 200, drag center = 156+40=196 → dist 4 → snap to 200 → x=160
    expect(r.x).toBe(160);
    expect(r.guides.some((g) => g.orientation === 'v' && g.position === 700)).toBe(true);
  });

  it('snaps layer to another layer edge in same board', () => {
    const other = textLayer('other', 100, 100, 80, 40);
    const drag = textLayer('drag', 98, 200, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 98,
      dragY: 200,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [other, drag],
    });
    expect(r.x).toBe(100);
    expect(r.guides.some((g) => g.orientation === 'v' && g.position === 600)).toBe(true);
  });

  it('returns board-local snapped coords (not world)', () => {
    const drag = textLayer('drag', 2, 3, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 2,
      dragY: 3,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
  });

  it('guides are in world coords (offset by layout position)', () => {
    const drag = textLayer('drag', 2, 3, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 2,
      dragY: 3,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    // vertical guide at board-local 0 → world 500
    const v = r.guides.find((g) => g.orientation === 'v');
    expect(v?.position).toBe(500);
    // horizontal guide at board-local 0 → world 300
    const h = r.guides.find((g) => g.orientation === 'h');
    expect(h?.position).toBe(300);
  });

  it('ignores the dragged layer from references', () => {
    const drag = textLayer('drag', 2, 3, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 2,
      dragY: 3,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    // Only board edges as reference → snap to 0,0
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
  });

  it('does not snap when far from all references', () => {
    const drag = textLayer('drag', 150, 150, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 150,
      dragY: 150,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    expect(r.x).toBe(150);
    expect(r.y).toBe(150);
    expect(r.guides).toHaveLength(0);
  });

  it('uses dragFrame for snap edges when provided (mesh warp)', () => {
    // Content at (50, 50), size 80x40, but visual frame at (42, 42), size 96x56
    // (padding + warp bounds). Snap should use frame edges, not content edges.
    const drag = textLayer('drag', 50, 50, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 50,
      dragY: 50,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      dragFrame: { x: 42, y: 42, width: 96, height: 56 },
    });
    // Frame left=42 → board left=0, dist=42 → no snap (threshold 4)
    // Frame center=42+48=90 → board center=200, dist=110 → no snap
    expect(r.guides).toHaveLength(0);
  });

  it('dragFrame snaps to board left edge and returns content coords', () => {
    // Content at (52, 52), frame at (44, 44) size 96x56.
    // Frame left=44 → board left=0, dist=44 → no.
    // Move so frame left=2 → snap to 0 → frame x=0 → content x = 0 + (52-44) = 8
    const drag = textLayer('drag', 52, 52, 80, 40);
    const r = computeLayerSnap({
      dragId: 'drag',
      dragX: 52,
      dragY: 52,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      dragFrame: { x: 2, y: 52, width: 96, height: 56 },
    });
    // frame left 2 → snap to 0 → snapped frame x=0 → content x = 52 + (0 - 2) = 50
    expect(r.x).toBe(50);
    expect(r.guides.some((g) => g.orientation === 'v')).toBe(true);
  });

  it('keeps the layer glued to its guide via held state (content origin + world guide)', () => {
    const drag = textLayer('drag', 2, 3, 80, 40);
    // First tick: content (2, 3) snaps to board edges → content origin 0,
    // world guide positions 500 (v) / 300 (h).
    const first = computeLayerSnap({
      dragId: 'drag',
      dragX: 2,
      dragY: 3,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
    });
    expect(first.x).toBe(0);
    const vGuide = first.guides.find((g) => g.orientation === 'v');
    const hGuide = first.guides.find((g) => g.orientation === 'h');
    const held: SnapHeldState = {
      x: vGuide ? { origin: first.x, guidePosition: vGuide.position } : null,
      y: hGuide ? { origin: first.y, guidePosition: hGuide.position } : null,
    };

    // Pointer moved 10px past both guides (outside the 8px capture band, inside
    // the 12px release band) → both axes stay held, and the re-emitted guides
    // stay at their world positions (no double board offset).
    const second = computeLayerSnap({
      dragId: 'drag',
      dragX: 10,
      dragY: 10,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      held,
      releaseThreshold: 12,
    });
    expect(second.x).toBe(0);
    expect(second.y).toBe(0);
    expect(second.guides.find((g) => g.orientation === 'v')?.position).toBe(500);
    expect(second.guides.find((g) => g.orientation === 'h')?.position).toBe(300);

    // Pointer 13px past the X guide (> release 12) → X releases, Y stays held.
    const third = computeLayerSnap({
      dragId: 'drag',
      dragX: 13,
      dragY: 10,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      held,
      releaseThreshold: 12,
    });
    expect(third.x).toBe(13);
    expect(third.y).toBe(0);
    expect(third.guides).toHaveLength(1);
    expect(third.guides[0].orientation).toBe('h');
  });

  it('holds a mesh-warp layer on its frame snap through the dragFrame origin delta', () => {
    // Content (52, 52) size 80x40, visual frame (44, 44) size 96x56 → originDelta = -8.
    const drag = textLayer('drag', 52, 52, 80, 40);
    // Tick 1: frame left = 2 → snaps to board left (0) → snapped frame x = 0 → content x = 50.
    const first = computeLayerSnap({
      dragId: 'drag',
      dragX: 52,
      dragY: 52,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      dragFrame: { x: 2, y: 52, width: 96, height: 56 },
    });
    expect(first.x).toBe(50);
    const vGuide = first.guides.find((g) => g.orientation === 'v');
    expect(vGuide).toBeDefined();
    const held: SnapHeldState = {
      x: vGuide ? { origin: first.x, guidePosition: vGuide.position } : null,
      y: null,
    };

    // Tick 2: frame left = 12 (content 62) → 12px past the frame guide (release
    // boundary) → still held, content x unchanged, world guide position stable.
    const second = computeLayerSnap({
      dragId: 'drag',
      dragX: 62,
      dragY: 52,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      dragFrame: { x: 12, y: 52, width: 96, height: 56 },
      held,
      releaseThreshold: 12,
    });
    expect(second.x).toBe(50);
    expect(second.guides.find((g) => g.orientation === 'v')?.position).toBe(500);

    // Tick 3: frame left = 13 (content 63) → 13px past → released.
    const third = computeLayerSnap({
      dragId: 'drag',
      dragX: 63,
      dragY: 52,
      dragWidth: 80,
      dragHeight: 40,
      layout: board,
      layers: [drag],
      dragFrame: { x: 13, y: 52, width: 96, height: 56 },
      held,
      releaseThreshold: 12,
    });
    expect(third.x).toBe(63);
    expect(third.guides.some((g) => g.orientation === 'v')).toBe(false);
  });
});
