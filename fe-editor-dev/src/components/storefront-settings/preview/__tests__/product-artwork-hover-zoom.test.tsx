import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ZoomMode } from '@/enums/storefront-settings.enum';
import { HOVER_ZOOM_LENS_RATIO, HOVER_ZOOM_SCALE } from '@/hooks/useHoverZoom';
import { TRANSFORM_REFERENCE_WIDTH } from '@/hooks/useImageEditTransform';
import ProductArtwork from '../ProductArtwork';

/** The artwork frame the lens measures against — 400 x 400 at the origin. */
const FRAME = { left: 0, top: 0, width: 400, height: 400 };

/** Lens edge at this frame size, per the design's 214/399 proportion. */
const LENS_SIZE = FRAME.width * HOVER_ZOOM_LENS_RATIO;

beforeAll(() => {
  /* jsdom lays nothing out, so every rect is 0 x 0 and the hook would divide by
     a zero-width frame. */
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return {
      ...FRAME,
      right: FRAME.left + FRAME.width,
      bottom: FRAME.top + FRAME.height,
      x: FRAME.left,
      y: FRAME.top,
      toJSON: () => ({}),
    } as DOMRect;
  };
});

beforeEach(() => {
  /* Pointer updates are coalesced into a frame, so the tests drive rAF rather
     than waiting on a real one. */
  vi.useFakeTimers();
  return () => vi.useRealTimers();
});

/** Runs the pending rAF flush the hook scheduled. */
function flushFrame() {
  act(() => {
    vi.advanceTimersByTime(32);
  });
}

/** A photo already saved from the `Edit image` modal, placed on the product. */
const SAVED_PHOTO = {
  url: 'blob:saved-photo',
  transform: { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
};

/** The resting state: the product shot alone, before any photo has been saved. */
function renderArtwork(zoomMode: ZoomMode) {
  render(<ProductArtwork zoomMode={zoomMode} isSticky={false} />);
  return screen.getByTestId('preview-artwork-frame');
}

/** The product carrying a saved photo — what the preview shows after `Save`. */
function renderArtworkWithPhoto(zoomMode: ZoomMode) {
  render(<ProductArtwork zoomMode={zoomMode} isSticky={false} savedPhoto={SAVED_PHOTO} />);
  return screen.getByTestId('preview-artwork-frame');
}

const lens = () => screen.queryByTestId('preview-artwork-zoom-lens');

/** The magnified copy inside the lens, whose offset selects the region shown. */
const lensImage = () => lens()?.querySelector('img') as HTMLImageElement;

/** A mouse pointer event at frame coordinates. */
function pointerAt(clientX: number, clientY: number) {
  return { clientX, clientY, pointerType: 'mouse' };
}

/** Reads a px style value back as a number. */
const px = (value: string) => Number.parseFloat(value);

describe('ProductArtwork hover zoom lens', () => {
  it('raises a lens over the artwork while hovered, and drops it on leave', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    expect(lens()).toBeNull();

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();
    expect(lens()).toBeInTheDocument();

    fireEvent.pointerLeave(frame);
    flushFrame();
    expect(lens()).toBeNull();
  });

  it('leaves the artwork underneath untransformed', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    /* The design magnifies via the lens layer, not by scaling the image below —
       the first img in the frame is the artwork, the second is the lens copy. */
    const artwork = frame.querySelector('img') as HTMLImageElement;
    expect(artwork.style.transform).toBe('');
    expect(artwork).not.toBe(lensImage());
  });

  it('sizes the lens to the design proportion and centres it on the cursor', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    const panel = lens() as HTMLElement;
    expect(px(panel.style.width)).toBeCloseTo(LENS_SIZE, 3);
    expect(px(panel.style.height)).toBeCloseTo(LENS_SIZE, 3);
    // Centred: 200 - size/2 on both axes.
    expect(px(panel.style.left)).toBeCloseTo(200 - LENS_SIZE / 2, 3);
    expect(px(panel.style.top)).toBeCloseTo(200 - LENS_SIZE / 2, 3);
  });

  it('magnifies the hovered point to 2x and holds it under the cursor', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(120, 260));
    flushFrame();

    const panel = lens() as HTMLElement;
    const image = lensImage();

    expect(px(image.style.width)).toBeCloseTo(FRAME.width * HOVER_ZOOM_SCALE, 3);
    expect(px(image.style.height)).toBeCloseTo(FRAME.height * HOVER_ZOOM_SCALE, 3);

    /* The whole point of the geometry: the magnified copy of the hovered pixel
       must land exactly under the cursor, so the lens shows what it covers. */
    const pointInLens = {
      x: px(image.style.left) + 120 * HOVER_ZOOM_SCALE,
      y: px(image.style.top) + 260 * HOVER_ZOOM_SCALE,
    };
    expect(pointInLens.x + px(panel.style.left)).toBeCloseTo(120, 3);
    expect(pointInLens.y + px(panel.style.top)).toBeCloseTo(260, 3);
  });

  it('follows the cursor across the frame', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(120, 120));
    flushFrame();
    const first = px((lens() as HTMLElement).style.left);

    fireEvent.pointerMove(frame, pointerAt(260, 120));
    flushFrame();
    const second = px((lens() as HTMLElement).style.left);

    expect(second - first).toBeCloseTo(140, 3);
  });

  it('keeps the lens inside the frame at the edges', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    /* Centring on a corner would hang half the lens outside the artwork, where
       it would show blank space beside the product. */
    fireEvent.pointerEnter(frame, pointerAt(0, 0));
    flushFrame();
    let panel = lens() as HTMLElement;
    expect(px(panel.style.left)).toBe(0);
    expect(px(panel.style.top)).toBe(0);

    fireEvent.pointerMove(frame, pointerAt(FRAME.width, FRAME.height));
    flushFrame();
    panel = lens() as HTMLElement;
    expect(px(panel.style.left)).toBeCloseTo(FRAME.width - LENS_SIZE, 3);
    expect(px(panel.style.top)).toBeCloseTo(FRAME.height - LENS_SIZE, 3);
  });

  it('clamps a pointer reported past the frame edge', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    /* The pointer can report a position outside the box on the tick it leaves;
       unclamped, the lens would jump off the artwork. */
    fireEvent.pointerEnter(frame, pointerAt(-80, 900));
    flushFrame();

    const panel = lens() as HTMLElement;
    expect(px(panel.style.left)).toBe(0);
    expect(px(panel.style.top)).toBeCloseTo(FRAME.height - LENS_SIZE, 3);
  });

  it('raises no lens under No zoom', () => {
    const frame = renderArtwork(ZoomMode.NONE);

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    expect(lens()).toBeNull();
  });

  it('raises no lens under Zoom on click, which opens the enlarged view instead', () => {
    const onZoomClick = vi.fn();
    render(<ProductArtwork zoomMode={ZoomMode.CLICK} isSticky={false} onZoomClick={onZoomClick} />);
    const frame = screen.getByTestId('preview-artwork-frame');

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    expect(lens()).toBeNull();
  });

  it('raises no lens for a touch pointer, which has no hover to leave', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    /* A tap fires pointerenter with no matching leave, which would strand the
       lens on screen. `Zoom on click` is the touch affordance. */
    fireEvent.pointerEnter(frame, { clientX: 200, clientY: 200, pointerType: 'touch' });
    flushFrame();

    expect(lens()).toBeNull();
  });

  it('hides the zoom badge while the lens is up', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    expect(frame.querySelector('svg')).toBeInTheDocument();

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    expect(frame.querySelector('svg')).toBeNull();
  });

  /* The lens sits centred on the cursor and shows where it is, so the pointer
     is hidden while zooming — an arrow would only cover what it points at.
     Marked on the frame rather than asserted through the hashed module class. */
  it('hides the cursor over the artwork under Zoom on hover', () => {
    expect(renderArtwork(ZoomMode.HOVER)).toHaveAttribute('data-hover-zoom', 'true');
  });

  it.each([
    ['No zoom', ZoomMode.NONE],
    ['Zoom on click', ZoomMode.CLICK],
  ])('keeps the ordinary cursor under %s', (_label, mode) => {
    expect(renderArtwork(mode)).not.toHaveAttribute('data-hover-zoom');
  });

  it('keeps the lens out of the accessibility tree', () => {
    const frame = renderArtwork(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    // Decorative: it duplicates artwork already on screen.
    expect(lens()).toHaveAttribute('aria-hidden');
  });

  /* The lens magnifies whatever the frame is showing, so once a photo is placed
     it is the photo — not the product shot underneath it. */
  it('magnifies the saved photo when one is placed', () => {
    const frame = renderArtworkWithPhoto(ZoomMode.HOVER);

    fireEvent.pointerEnter(frame, pointerAt(200, 200));
    flushFrame();

    expect(lensImage().getAttribute('src')).toBe(SAVED_PHOTO.url);
  });
});

/* The product shot is always there — it is the item being previewed. `Save` adds
   the buyer's photo on top of it, and nothing before `Save` does. */
describe('ProductArtwork saved photo', () => {
  it('shows the product shot alone before any photo is saved', () => {
    renderArtwork(ZoomMode.NONE);

    expect(screen.queryByTestId('preview-saved-photo')).toBeNull();
    /* The product is still drawn — an empty frame would read as a broken
       image rather than as a product page. */
    expect(screen.getByTestId('preview-artwork-frame').querySelector('img')).toBeInTheDocument();
  });

  it('layers the saved photo over the product once it exists', () => {
    renderArtworkWithPhoto(ZoomMode.NONE);

    const photo = screen.getByTestId('preview-saved-photo');
    expect(photo.querySelector('img')?.getAttribute('src')).toBe(SAVED_PHOTO.url);
    /* Over the product, not instead of it. */
    expect(screen.getByTestId('preview-artwork-frame').querySelector('img')).toBeInTheDocument();
  });

  /* The committed placement has to carry over, or the preview would show the
     photo somewhere other than where it was left.

     The pan arrives as a percentage of this frame rather than the pixels the
     editor captured: this frame is smaller than the editor's canvas, so raw
     pixels would push the photo proportionally further off-centre than the
     buyer placed it. Scale and rotation are dimensionless and carry over as-is. */
  it('applies the transform the editor committed', () => {
    render(
      <ProductArtwork
        zoomMode={ZoomMode.NONE}
        isSticky={false}
        savedPhoto={{
          url: 'blob:saved-photo',
          transform: { offsetX: 24, offsetY: -8, scale: 1.5, rotation: 30 },
        }}
      />,
    );

    const { transform } = screen.getByTestId('preview-saved-photo').style;
    const [, panX, panY] = /translate\((-?[\d.]+)%, (-?[\d.]+)%\)/.exec(transform) as string[];
    expect(Number(panX)).toBeCloseTo((24 / TRANSFORM_REFERENCE_WIDTH) * 100);
    expect(Number(panY)).toBeCloseTo((-8 / TRANSFORM_REFERENCE_WIDTH) * 100);
    expect(transform).toContain('rotate(30deg)');
    expect(transform).toContain('scale(1.5)');
  });
});
