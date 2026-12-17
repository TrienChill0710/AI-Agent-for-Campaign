import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EditImageOverlay from '@/components/storefront-settings/overlays/EditImageOverlay';
import { EditImageAction, PreviewDevice } from '@/enums/storefront-settings.enum';
import { type ImageEditTransform, useImageEditTransform } from '@/hooks/useImageEditTransform';
import { HOLD_STEP_FACTOR } from '@/hooks/usePressAndHoldRepeat';
import EditImageToolbar, { type EditImageTools } from '../EditImageToolbar';

const ALL_TOOLS: EditImageTools = { canMove: true, canZoom: true, canRotate: true };

beforeEach(() => {
  vi.useFakeTimers();
  return () => vi.useRealTimers();
});

function renderToolbar() {
  const onAction = vi.fn();
  render(
    <EditImageToolbar
      onAction={onAction}
      onReplace={() => {}}
      onSave={() => {}}
      tools={ALL_TOOLS}
    />,
  );
  return { onAction, button: screen.getByRole('button', { name: 'Move image right' }) };
}

/** Advances past the hold delay and through `ticks` repeat intervals. */
function hold(ticks: number) {
  act(() => {
    vi.advanceTimersByTime(300 + 50 * ticks);
  });
}

describe('EditImageToolbar press and hold', () => {
  it('steps once at full size for a plain click', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.click(button);

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith(EditImageAction.MOVE_RIGHT, 1);
  });

  /* The whole point of the hold: it keeps acting, at a smaller step than the
     deliberate click that started it. */
  it('keeps stepping while held, at a reduced step', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 0 });
    hold(3);

    expect(onAction).toHaveBeenCalledTimes(3);
    for (const call of onAction.mock.calls) {
      expect(call).toEqual([EditImageAction.MOVE_RIGHT, HOLD_STEP_FACTOR]);
    }
    expect(HOLD_STEP_FACTOR).toBeLessThan(1);
  });

  /* Nothing repeats until the press has been held — a quick tap must not smear
     into a run of extra steps. */
  it('does not repeat before the hold delay elapses', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(299);
    });

    expect(onAction).not.toHaveBeenCalled();
  });

  it('stops repeating when the pointer is released', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 0 });
    hold(2);
    const whenReleased = onAction.mock.calls.length;

    fireEvent.pointerUp(button);
    hold(5);

    expect(onAction).toHaveBeenCalledTimes(whenReleased);
  });

  /* The second half of the stop rule: dragging off the button ends the action
     just as releasing does. */
  it('stops repeating when the pointer leaves the button', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 0 });
    hold(2);
    const whenLeft = onAction.mock.calls.length;

    fireEvent.pointerLeave(button);
    hold(5);

    expect(onAction).toHaveBeenCalledTimes(whenLeft);
  });

  /* A touch that turns into a scroll fires neither up nor leave, so without
     this the timer would run for the rest of the session. */
  it('stops repeating when the pointer is cancelled', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 0 });
    hold(2);
    const whenCancelled = onAction.mock.calls.length;

    fireEvent.pointerCancel(button);
    hold(5);

    expect(onAction).toHaveBeenCalledTimes(whenCancelled);
  });

  /* A right-click opens a context menu, which swallows the release that would
     otherwise have stopped the repeat. */
  it('ignores a non-primary button', () => {
    const { onAction, button } = renderToolbar();

    fireEvent.pointerDown(button, { button: 2 });
    hold(5);

    expect(onAction).not.toHaveBeenCalled();
  });

  /* The repeat must not outlive the button: turning a tool off unmounts it
     without ever firing pointerup. */
  it('stops repeating once the toolbar unmounts', () => {
    const onAction = vi.fn();
    const { unmount } = render(
      <EditImageToolbar
        onAction={onAction}
        onReplace={() => {}}
        onSave={() => {}}
        tools={ALL_TOOLS}
      />,
    );

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move image right' }), { button: 0 });
    hold(2);
    const whenUnmounted = onAction.mock.calls.length;

    unmount();
    hold(5);

    expect(onAction).toHaveBeenCalledTimes(whenUnmounted);
  });
});

/** Matches `MOVE_STEP` in `useImageEditTransform`. */
const MOVE_STEP = 12;

/* The overlay wired to real transform state, so these assertions follow the
   whole path — button, hold timer, reducer, rendered transform — rather than
   stopping at a spy. The toolbar is shared with the popup's own panel, so what
   holds here holds for both surfaces. */
function renderModal() {
  const seen: { transform: ImageEditTransform } = {
    transform: { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
  };

  function Harness() {
    const { transform, applyAction, updateTransform } = useImageEditTransform();
    const [isOpen, setIsOpen] = useState(true);
    seen.transform = transform;

    return (
      <EditImageOverlay
        isOpen={isOpen}
        device={PreviewDevice.DESKTOP}
        src='blob:photo-1'
        transform={transform}
        updateTransform={updateTransform}
        onAction={applyAction}
        onReplaceFile={() => {}}
        onSave={() => setIsOpen(false)}
        onCancel={() => setIsOpen(false)}
        tools={ALL_TOOLS}
      />
    );
  }

  render(<Harness />);
  return seen;
}

describe('Edit image modal press and hold', () => {
  it('moves by one full step for a click', () => {
    const seen = renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Move image right' }));

    expect(seen.transform.offsetX).toBe(MOVE_STEP);
  });

  /* The reduced step is what makes holding usable: three ticks must still land
     short of a single deliberate click. */
  it('moves by a smaller amount per tick while held', () => {
    const seen = renderModal();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move image right' }), { button: 0 });
    hold(3);

    expect(seen.transform.offsetX).toBeCloseTo(MOVE_STEP * HOLD_STEP_FACTOR * 3);
    expect(seen.transform.offsetX).toBeLessThan(MOVE_STEP);
  });

  it('stops moving once the pointer leaves the button', () => {
    const seen = renderModal();
    const button = screen.getByRole('button', { name: 'Move image right' });

    fireEvent.pointerDown(button, { button: 0 });
    hold(2);
    const whenLeft = seen.transform.offsetX;
    expect(whenLeft).toBeGreaterThan(0);

    fireEvent.pointerLeave(button);
    hold(5);

    expect(seen.transform.offsetX).toBe(whenLeft);
  });

  /* Releasing after a hold still raises a click. Letting it through tacked a
     full step onto the end of every glide, which is what a buyer saw as the
     image jumping the moment they let go. */
  it('adds no extra step when a hold ends in a release', () => {
    const seen = renderModal();
    const button = screen.getByRole('button', { name: 'Move image right' });

    fireEvent.pointerDown(button, { button: 0 });
    hold(4);
    const whileHeld = seen.transform.offsetX;

    /* The full release: pointerup, then the click the browser raises after it. */
    fireEvent.pointerUp(button);
    fireEvent.click(button);

    expect(seen.transform.offsetX).toBe(whileHeld);
  });

  /* The suppression must not outlast the gesture that earned it — the very next
     tap is an ordinary tap and has to step in full. */
  it('steps again on the next tap after a hold', () => {
    const seen = renderModal();
    const button = screen.getByRole('button', { name: 'Move image right' });

    fireEvent.pointerDown(button, { button: 0 });
    hold(4);
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    const afterHold = seen.transform.offsetX;

    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.pointerUp(button);
    fireEvent.click(button);

    expect(seen.transform.offsetX).toBe(afterHold + MOVE_STEP);
  });

  /* Leaving the button ends the hold too, and the browser can still raise a
     click on it afterwards — that one must be swallowed as well. */
  it('adds no extra step when a hold ends by leaving the button', () => {
    const seen = renderModal();
    const button = screen.getByRole('button', { name: 'Move image right' });

    fireEvent.pointerDown(button, { button: 0 });
    hold(4);
    const whileHeld = seen.transform.offsetX;

    fireEvent.pointerLeave(button);
    fireEvent.click(button);

    expect(seen.transform.offsetX).toBe(whileHeld);
  });

  /* A press released before the delay never repeated, so it is a plain tap and
     must still step exactly once. */
  it('still steps once for a press released before the repeat begins', () => {
    const seen = renderModal();
    const button = screen.getByRole('button', { name: 'Move image right' });

    fireEvent.pointerDown(button, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.pointerUp(button);
    fireEvent.click(button);

    expect(seen.transform.offsetX).toBe(MOVE_STEP);
  });

  /* Zoom clamps at MAX_SCALE, so a long hold must settle at the ceiling rather
     than run past it — the same bound a click respects. */
  it('clamps a held zoom to the same ceiling a click respects', () => {
    const seen = renderModal();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Zoom image in' }), { button: 0 });
    hold(200);

    expect(seen.transform.scale).toBe(2);
  });
});
