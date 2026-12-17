import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import ZoomLightbox from '../ZoomLightbox';
import { maxPanOffset } from '@/hooks/useZoomPan';

/** The card's laid-out size — jsdom reports 0 for every box otherwise. */
const CARD = 538;

/** Matches `ZoomLightbox`'s own zoomed scale and its base corner crop. */
const ZOOMED_SCALE = 2.2;
const BASE_IMAGE_SCALE = 1.04;

/** What the image is really painted at, which is what bounds the pan. */
const EFFECTIVE_ZOOMED_SCALE = ZOOMED_SCALE * BASE_IMAGE_SCALE;

/* Patches applied to shared prototypes, restored in `afterAll` so they cannot
   leak into other suites sharing this worker. */
const originals = {
  offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
  offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight'),
  setPointerCapture: Element.prototype.setPointerCapture,
  releasePointerCapture: Element.prototype.releasePointerCapture,
  hasPointerCapture: Element.prototype.hasPointerCapture,
};

beforeAll(() => {
  /* The pan limits come from `offsetWidth/Height`, which jsdom always reports as
     0 — every drag would clamp to nothing. Defined here as the card's real
     laid-out size. */
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get: () => CARD,
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => CARD,
  });

  /* jsdom implements none of these, and the drag calls them around every
     gesture. */
  Element.prototype.setPointerCapture = function setPointerCapture() {};
  Element.prototype.releasePointerCapture = function releasePointerCapture() {};
  Element.prototype.hasPointerCapture = function hasPointerCapture() {
    return true;
  };
});

afterAll(() => {
  /* jsdom defines both on the prototype, so the descriptors are always present
     — restoring them is enough, with no delete branch to consider. */
  if (originals.offsetWidth) {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originals.offsetWidth);
  }
  if (originals.offsetHeight) {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originals.offsetHeight);
  }
  Element.prototype.setPointerCapture = originals.setPointerCapture;
  Element.prototype.releasePointerCapture = originals.releasePointerCapture;
  Element.prototype.hasPointerCapture = originals.hasPointerCapture;
});

function renderLightbox() {
  const user = userEvent.setup();
  render(<ZoomLightbox isOpen onOpenChange={() => {}} />);
  return { user };
}

/** The fixed-size card: the window the magnified image is viewed through. */
const artwork = () => screen.getByTestId('zoom-lightbox-artwork');

/** The image inside it, which carries the zoom and pan transform. */
const artworkImage = () => artwork().querySelector('img') as HTMLImageElement;

/** Drags from (0,0) by (dx, dy). */
function drag(dx: number, dy: number) {
  const target = artwork();
  fireEvent.pointerDown(target, { clientX: 0, clientY: 0, pointerId: 1 });
  fireEvent.pointerMove(target, { clientX: dx, clientY: dy, pointerId: 1 });
  fireEvent.pointerUp(target, { clientX: dx, clientY: dy, pointerId: 1 });
}

/** The translate component of the image's transform, as [x, y] px. */
function translation(): [number, number] {
  const { transform } = artworkImage().style;
  const match = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(transform);
  if (!match) throw new Error(`no translate in "${transform}"`);
  return [Number.parseFloat(match[1]), Number.parseFloat(match[2])];
}

/** The scale component of the image's transform. */
function imageScale(): number {
  const { transform } = artworkImage().style;
  const match = /scale\(([\d.]+)\)/.exec(transform);
  if (!match) throw new Error(`no scale in "${transform}"`);
  return Number.parseFloat(match[1]);
}

describe('ZoomLightbox drag to pan', () => {
  /* The whole point of the layering: the card is a fixed window and only the
     image inside it magnifies. Scaling the card would grow the enlarged view
     past the design's frame and out over the storefront behind it. */
  it('magnifies the image inside the card, leaving the card itself unscaled', async () => {
    const { user } = renderLightbox();

    expect(artwork().style.transform).toBe('');
    expect(imageScale()).toBeCloseTo(BASE_IMAGE_SCALE, 5);

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    // The card is untouched; the image carries the zoom, base crop folded in.
    expect(artwork().style.transform).toBe('');
    expect(imageScale()).toBeCloseTo(EFFECTIVE_ZOOMED_SCALE, 5);
  });

  it('does not pan at fit scale, where nothing is hidden', async () => {
    renderLightbox();

    expect(artwork()).not.toHaveAttribute('data-pannable');

    drag(60, 40);

    expect(translation()).toEqual([0, 0]);
  });

  it('pans by the pointer distance once zoomed', async () => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    expect(artwork()).toHaveAttribute('data-pannable', 'true');

    drag(60, 40);

    /* One-to-one with the cursor: the translate is applied before the scale, so
       the artwork keeps up with the pointer instead of outrunning it. */
    expect(translation()).toEqual([60, 40]);
  });

  it('accumulates across separate drags', async () => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    drag(50, 0);
    drag(30, 0);

    expect(translation()[0]).toBe(80);
  });

  it('clamps the pan to the hidden overflow', async () => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    /* Scaling from the centre hides half the overflow past each edge, so that
       half is the furthest a drag should reach — beyond it the card's own blank
       fill would come into view beside the product. */
    const limit = maxPanOffset(CARD, EFFECTIVE_ZOOMED_SCALE);
    expect(limit).toBeGreaterThan(0);

    drag(10_000, -10_000);

    const [x, y] = translation();
    expect(x).toBeCloseTo(limit, 3);
    expect(y).toBeCloseTo(-limit, 3);
  });

  /* Dragging into a corner hits both axis limits at once. At the limit the
     scaled artwork's edge lands exactly on the card's, so the product still
     covers the frame edge-to-edge and never spills past the modal. */
  it.each([
    ['top-left', -1, -1],
    ['top-right', 1, -1],
    ['bottom-left', -1, 1],
    ['bottom-right', 1, 1],
  ])('keeps the artwork inside the modal when dragged to the %s corner', async (_c, sx, sy) => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    const limit = maxPanOffset(CARD, EFFECTIVE_ZOOMED_SCALE);
    drag(sx * 10_000, sy * 10_000);

    const [x, y] = translation();
    expect(x).toBeCloseTo(sx * limit, 3);
    expect(y).toBeCloseTo(sy * limit, 3);

    /* The offset never exceeds half the overflow, which is the exact distance
       that brings the furthest hidden edge flush with the card. */
    const scaledSize = CARD * EFFECTIVE_ZOOMED_SCALE;
    const imageStart = (CARD - scaledSize) / 2 + x;
    expect(imageStart).toBeLessThanOrEqual(0);
    expect(imageStart + scaledSize).toBeGreaterThanOrEqual(CARD);
  });

  it('re-centres when the zoom changes, so no card shows beside the artwork', async () => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    drag(120, 90);
    expect(translation()).toEqual([120, 90]);

    /* The pan was clamped to the zoomed overflow; carried into fit scale it
       would strand the artwork off-centre with blank card beside it. */
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));

    expect(translation()).toEqual([0, 0]);
  });

  it('keeps the zoom controls and close button usable while pannable', async () => {
    const { user } = renderLightbox();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    /* The artwork takes back pointer events to be draggable, so it must not end
       up covering the controls layered above it. */
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Close the enlarged view/ })).toBeEnabled();
  });
});
