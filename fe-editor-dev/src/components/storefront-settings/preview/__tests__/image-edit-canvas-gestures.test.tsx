import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import ImageEditCanvas from '../ImageEditCanvas';
import type { EditImageTools } from '../EditImageToolbar';
import {
  type ImageEditTransform,
  maxOffset,
  TRANSFORM_REFERENCE_WIDTH,
} from '@/hooks/useImageEditTransform';

/** The frame the gestures measure against — 400 x 400, centred on (200, 200). */
const FRAME = { left: 0, top: 0, width: 400, height: 400 };

/**
 * A screen-pixel drag distance, as the offset the gesture stores for it.
 *
 * The offset is held against `TRANSFORM_REFERENCE_WIDTH` rather than in screen
 * pixels, so the storefront's smaller frame can replay the same placement. The
 * two are close but not equal here — this frame is 400px wide — so the
 * conversion is spelled out rather than assumed away.
 */
const asOffset = (screenPx: number) => (screenPx * TRANSFORM_REFERENCE_WIDTH) / FRAME.width;

beforeAll(() => {
  /* jsdom lays nothing out, so every rect is 0 x 0 — the gestures would divide
     by a zero radius and clamp against a zero-width frame. Both the frame and
     the elements inside it report the same box, which is all the hook reads. */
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

  /* jsdom implements neither, and the hook calls both around every gesture. */
  Element.prototype.setPointerCapture = function setPointerCapture() {};
  Element.prototype.releasePointerCapture = function releasePointerCapture() {};
  Element.prototype.hasPointerCapture = function hasPointerCapture() {
    return true;
  };
});

/** Every image tool on — the state the design's eight-button toolbar draws. */
const ALL_TOOLS: EditImageTools = { canMove: true, canZoom: true, canRotate: true };

/** Renders the canvas with real state, exposing the live transform for assertions. */
function renderCanvas(tools: EditImageTools = ALL_TOOLS) {
  const seen: { transform: ImageEditTransform } = {
    transform: { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  };

  function Harness() {
    const [transform, setTransform] = useState<ImageEditTransform>(seen.transform);
    seen.transform = transform;
    return (
      <ImageEditCanvas
        src='blob:buyer-photo'
        transform={transform}
        updateTransform={setTransform}
        tools={tools}
      />
    );
  }

  render(<Harness />);
  return seen;
}

const selection = () => screen.getByTestId('image-edit-selection');

/** One press-move-release stroke on a target, in viewport coordinates. */
function drag(target: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }) {
  fireEvent.pointerDown(target, { pointerId: 1, clientX: from.x, clientY: from.y });
  fireEvent.pointerMove(selection(), { pointerId: 1, clientX: to.x, clientY: to.y });
  fireEvent.pointerUp(selection(), { pointerId: 1, clientX: to.x, clientY: to.y });
}

describe('ImageEditCanvas direct manipulation', () => {
  it('pans the artwork when the selection is dragged', () => {
    const seen = renderCanvas();

    drag(selection(), { x: 200, y: 200 }, { x: 240, y: 230 });

    expect(seen.transform.offsetX).toBeCloseTo(asOffset(40));
    expect(seen.transform.offsetY).toBeCloseTo(asOffset(30));
    /* A move must not disturb the other two channels. */
    expect(seen.transform.scale).toBe(1);
    expect(seen.transform.rotation).toBe(0);
  });

  /* A hard drag stops with the photo's edge on the background's edge: far
     enough that the buyer can place it in any corner, not so far that it leaves
     the product shot behind. */
  it('lets a pan reach the background edge and stop there', () => {
    const seen = renderCanvas();

    drag(selection(), { x: 200, y: 200 }, { x: 5000, y: 5000 });

    const limit = maxOffset(1);
    expect(seen.transform.offsetX).toBeCloseTo(limit.x);
    expect(seen.transform.offsetY).toBeCloseTo(limit.y);
    /* The axes differ because the design's frame insets do — 14.15% beside the
       frame, 12.3% above it — so a square bound would either stop short on one
       axis or overshoot on the other. */
    expect(limit.y).toBeLessThan(limit.x);
  });

  /* Zooming out shrinks the photo, so its edge starts further from the
     background's and it must be allowed to travel further to reach it. */
  it('widens the reachable area as the photo is zoomed out', () => {
    expect(maxOffset(0.5).x).toBeGreaterThan(maxOffset(1).x);
    expect(maxOffset(2).x).toBeLessThan(maxOffset(1).x);
  });

  it('scales up when a corner grip is dragged away from the centre', () => {
    const seen = renderCanvas();

    /* Grab at (300, 200) — 100px right of centre — and pull to 200px out, so
       the pointer is twice as far as it started. */
    drag(screen.getByTestId('image-edit-grip-bottomRight'), { x: 300, y: 200 }, { x: 400, y: 200 });

    expect(seen.transform.scale).toBe(2);
    expect(seen.transform.offsetX).toBe(0);
  });

  it('scales down when a corner grip is dragged toward the centre', () => {
    const seen = renderCanvas();

    drag(screen.getByTestId('image-edit-grip-bottomRight'), { x: 300, y: 200 }, { x: 250, y: 200 });

    expect(seen.transform.scale).toBe(0.5);
  });

  /* Both routes share one range, so a drag cannot reach a size the toolbar
     buttons refuse. */
  it('clamps scale to the shared maximum', () => {
    const seen = renderCanvas();

    drag(
      screen.getByTestId('image-edit-grip-bottomRight'),
      { x: 300, y: 200 },
      { x: 5000, y: 200 },
    );

    expect(seen.transform.scale).toBe(2);
  });

  it('rotates by the angle swept around the centre', () => {
    const seen = renderCanvas();

    /* From due-right of centre to due-below it — a quarter turn. */
    drag(screen.getByTestId('image-edit-rotate'), { x: 300, y: 200 }, { x: 200, y: 300 });

    expect(seen.transform.rotation).toBeCloseTo(90, 5);
    expect(seen.transform.scale).toBe(1);
  });

  it('marks the selection while a gesture is running, and clears it after', () => {
    renderCanvas();

    fireEvent.pointerDown(selection(), { pointerId: 1, clientX: 200, clientY: 200 });
    expect(selection()).toHaveAttribute('data-gesture', 'move');

    fireEvent.pointerUp(selection(), { pointerId: 1, clientX: 200, clientY: 200 });
    expect(selection()).not.toHaveAttribute('data-gesture');
  });

  /* A grip sits inside the draggable box, so without stopPropagation the press
     would start a pan as well and the two gestures would fight. */
  it('starts a resize, not a pan, when a grip is pressed', () => {
    renderCanvas();

    fireEvent.pointerDown(screen.getByTestId('image-edit-grip-topLeft'), {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });

    expect(selection()).toHaveAttribute('data-gesture', 'resize');
  });

  it('ignores a move that never began with a press', () => {
    const seen = renderCanvas();

    fireEvent.pointerMove(selection(), { pointerId: 1, clientX: 350, clientY: 350 });

    expect(seen.transform).toEqual({ offsetX: 0, offsetY: 0, scale: 1, rotation: 0 });
  });

  /* The gestures are a pointer shortcut to the toolbar's transforms, so a tool
     the merchant turned off must be unreachable both ways — otherwise a buyer
     could drag a change the storefront does not offer. */
  describe('gated on the storefront image tools', () => {
    it('does not pan while Allow move is off', () => {
      const seen = renderCanvas({ canMove: false, canZoom: true, canRotate: true });

      drag(selection(), { x: 200, y: 200 }, { x: 260, y: 260 });

      expect(seen.transform.offsetX).toBe(0);
      expect(seen.transform.offsetY).toBe(0);
    });

    it('draws no resize grips while Allow zoom is off', () => {
      renderCanvas({ canMove: true, canZoom: false, canRotate: true });

      expect(screen.queryByTestId('image-edit-grip-topLeft')).toBeNull();
      expect(screen.queryByTestId('image-edit-grip-bottomRight')).toBeNull();
    });

    it('draws no rotate badge while Allow rotate is off', () => {
      renderCanvas({ canMove: true, canZoom: true, canRotate: false });

      expect(screen.queryByTestId('image-edit-rotate')).toBeNull();
    });

    it('keeps the grips and badge while their tools are on', () => {
      renderCanvas();

      expect(screen.getByTestId('image-edit-grip-topLeft')).toBeInTheDocument();
      expect(screen.getByTestId('image-edit-rotate')).toBeInTheDocument();
    });

    /* Only the disabled gesture is withheld — the others keep working from the
       very same selection. */
    it('still resizes while only Allow move is off', () => {
      const seen = renderCanvas({ canMove: false, canZoom: true, canRotate: true });

      drag(
        screen.getByTestId('image-edit-grip-bottomRight'),
        { x: 300, y: 200 },
        { x: 400, y: 200 },
      );

      expect(seen.transform.scale).toBe(2);
      expect(seen.transform.offsetX).toBe(0);
    });
  });
});

/* The two layers are what the editor is: the product shot is the backdrop the
   buyer is placing onto, and their photo is the subject sitting in the frame. */
describe('ImageEditCanvas layering', () => {
  it('paints the product shot behind the buyer photo, not the photo itself', () => {
    renderCanvas();

    const background = screen.getByTestId('image-edit-background') as HTMLImageElement;
    expect(background.getAttribute('src')).not.toBe('blob:buyer-photo');
    expect(background.getAttribute('src')).toContain('pillow-preview');
  });

  /* The frame must be the photo's own edge. Both live in the transformed
     wrapper, so one transform is proof they cannot come apart — a photo outside
     it would slide behind a frame that stayed put. */
  it('keeps the photo and its frame inside the one transformed wrapper', () => {
    renderCanvas();

    const wrapper = selection();
    expect(wrapper).toContainElement(screen.getByTestId('image-edit-photo'));
    expect(wrapper.querySelector('img')?.getAttribute('src')).toBe('blob:buyer-photo');
  });

  it('moves the photo frame with the transform the actions write', () => {
    renderCanvas();

    drag(selection(), { x: 200, y: 200 }, { x: 230, y: 210 });

    /* The wrapper carries photo, frame and grips, so asserting its transform
       covers all three at once.

       Percentages, not pixels: the storefront's saved-photo layer replays this
       same value in a smaller frame, and only a frame-relative pan lands on the
       same spot of the product in both. */
    /* Parsed back out rather than string-matched: the conversion runs the pan
       through two divisions, so the last decimal place is a float artifact and
       not part of the behaviour being pinned. */
    const [, panX, panY] = /translate\((-?[\d.]+)%, (-?[\d.]+)%\)/.exec(
      selection().style.transform,
    ) as string[];
    expect(Number(panX)).toBeCloseTo((asOffset(30) / TRANSFORM_REFERENCE_WIDTH) * 100);
    expect(Number(panY)).toBeCloseTo((asOffset(10) / TRANSFORM_REFERENCE_WIDTH) * 100);
  });
});
