import { describe, expect, it } from 'vitest';
import { EditImageAction } from '@/enums/storefront-settings.enum';
import {
  type ImageEditTransform,
  INITIAL_TRANSFORM,
  maxOffset,
  reduceTransform,
  toCssTransform,
  TRANSFORM_REFERENCE_WIDTH,
} from '@/hooks/useImageEditTransform';

/**
 * The placement's frame-independence — the contract that keeps the popup panel
 * and the storefront preview showing the same thing.
 *
 * The bug this pins: the pan was emitted as the raw pixels captured in the
 * popup's canvas, then replayed unchanged in the storefront's product frame.
 * That frame is smaller, so the photo landed proportionally further from centre
 * and read as both offset and oversized against the product — the two surfaces
 * disagreed about a placement the buyer had approved once.
 *
 * Percentages fix it because both frames are sized by the same percentage
 * insets: a pan expressed as a fraction of the frame resolves to the same
 * relative spot at any size, with no measurement and no JS.
 */

/** A pan, a zoom and a turn together — the general case, not one axis at a time. */
const PLACEMENT: ImageEditTransform = {
  offsetX: 48,
  offsetY: -24,
  scale: 1.4,
  rotation: 30,
};

/** The percentage pair `toCssTransform` wrote, as numbers. */
function panOf(transform: ImageEditTransform) {
  const match = /translate\((-?[\d.]+)%, (-?[\d.]+)%\)/.exec(toCssTransform(transform));
  if (!match) throw new Error(`no percentage pan in: ${toCssTransform(transform)}`);
  return { x: Number(match[1]), y: Number(match[2]) };
}

describe('toCssTransform', () => {
  it('emits the pan as a percentage rather than raw pixels', () => {
    /* Percentages resolve against the element's own box, which is the frame the
       insets defined — so the same string scales itself on every surface. A
       `px` pan is what made the two frames disagree. */
    expect(toCssTransform(PLACEMENT)).toContain('%');
    expect(toCssTransform(PLACEMENT)).not.toContain('px');
  });

  it('scales the pan by the reference width', () => {
    const { x, y } = panOf(PLACEMENT);

    expect(x).toBeCloseTo((48 / TRANSFORM_REFERENCE_WIDTH) * 100);
    expect(y).toBeCloseTo((-24 / TRANSFORM_REFERENCE_WIDTH) * 100);
  });

  it('uses one denominator for both axes', () => {
    /* CSS resolves percentage translates against the element's *width* on both
       axes. Dividing the vertical pan by a height would land it off-target on
       any frame that is not square — the same trap the canvas's own CSS notes
       for percentage margins. */
    const square = panOf({ ...INITIAL_TRANSFORM, offsetX: 40, offsetY: 40 });

    expect(square.x).toBeCloseTo(square.y);
  });

  it('carries scale and rotation through unchanged', () => {
    /* Both are dimensionless, so they need no conversion — and must not get
       one, or a committed zoom would come back a different size. */
    const css = toCssTransform(PLACEMENT);

    expect(css).toContain('rotate(30deg)');
    expect(css).toContain('scale(1.4)');
  });

  it('translates before it rotates and scales', () => {
    /* Order is the reason the pan reads in the frame's own axes rather than
       being multiplied by the zoom and turned by the rotation. */
    const css = toCssTransform(PLACEMENT);

    expect(css.indexOf('translate')).toBeLessThan(css.indexOf('rotate'));
    expect(css.indexOf('rotate')).toBeLessThan(css.indexOf('scale'));
  });

  it('leaves the origin at the origin', () => {
    expect(panOf(INITIAL_TRANSFORM)).toEqual({ x: 0, y: 0 });
  });

  it('puts the photo on the same relative spot in frames of different sizes', () => {
    /* The regression itself, in the terms the buyer experiences it. The popup
       canvas and the product frame differ in width; the placement is committed
       once and replayed in both, so the offset in *frame widths* — not in px —
       is what has to match. */
    const popupFrameWidth = 485;
    const previewFrameWidth = 340;
    const { x } = panOf(PLACEMENT);

    /* One percentage, resolved against each frame. */
    const inPopupPx = (x / 100) * popupFrameWidth;
    const inPreviewPx = (x / 100) * previewFrameWidth;

    /* Different pixel distances, as they must be — a smaller frame moves the
       photo less — but the same fraction of the frame, which is what makes the
       two look alike. */
    expect(inPopupPx / popupFrameWidth).toBeCloseTo(inPreviewPx / previewFrameWidth);
    expect(inPreviewPx).toBeLessThan(inPopupPx);
  });
});

/**
 * How far the photo may be panned.
 *
 * The bug this pins: the bound was a flat quarter of the frame, which stopped
 * the photo well short of the background's edge — the buyer could see room
 * they could not reach, and could not place the photo in a corner at all.
 */
describe('maxOffset', () => {
  /* At 1× the photo fills the frame, so the reachable distance is exactly the
     gap between the frame's edge and the canvas's — the design's own insets,
     14.15% and 12.3% of the canvas, expressed in offset units. */
  it('reaches exactly the background edge at natural size', () => {
    const { x, y } = maxOffset(1);
    /* The frame is 71.7% of the canvas wide, and offsets are stored against the
       reference width, so one canvas-width is REF / 0.717 offset units. */
    const perCanvasWidth = TRANSFORM_REFERENCE_WIDTH / 0.717;

    expect(x).toBeCloseTo(0.1415 * perCanvasWidth, 1);
    expect(y).toBeCloseTo(0.123 * perCanvasWidth, 1);
  });

  it('scales inversely with zoom', () => {
    /* The offset is applied before `scale` in the CSS transform, so the browser
       multiplies the two — halving the zoom halves each stored unit's on-screen
       effect, and the bound has to double to still reach the edge. */
    expect(maxOffset(0.5).x).toBeCloseTo(maxOffset(1).x * 2);
    expect(maxOffset(2).x).toBeCloseTo(maxOffset(1).x / 2);
  });

  it('gives the horizontal axis more room than the vertical', () => {
    /* Because the frame sits further from the canvas's sides than its top and
       bottom. One symmetric bound could not be right for both. */
    const { x, y } = maxOffset(1);

    expect(x).toBeGreaterThan(y);
  });

  it('stops the toolbar at the same edge a drag reaches', () => {
    /* The buttons are the accessible route to the same placements, so pressing
       one many times must land exactly where a hard drag does — no further, and
       no shorter. */
    let transform = INITIAL_TRANSFORM;
    for (let index = 0; index < 200; index += 1) {
      transform = reduceTransform(transform, EditImageAction.MOVE_RIGHT);
    }

    expect(transform.offsetX).toBeCloseTo(maxOffset(1).x);
  });

  it('pulls an edge-parked photo back in range when it is zoomed in', () => {
    /* Zooming in narrows the reachable area. Without a re-clamp the photo would
       be left beyond the new bound — background showing past its edge, and no
       drag able to recover it, since every drag is clamped too. */
    const parked: ImageEditTransform = { ...INITIAL_TRANSFORM, offsetX: maxOffset(1).x };

    const zoomed = reduceTransform(parked, EditImageAction.ZOOM_IN);

    expect(zoomed.offsetX).toBeLessThan(parked.offsetX);
    expect(zoomed.offsetX).toBeCloseTo(maxOffset(zoomed.scale).x);
  });
});
