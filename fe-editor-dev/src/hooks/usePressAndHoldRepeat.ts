'use client';

import { useCallback, useEffect, useRef } from 'react';

/** How long a press must be held before the repeat takes over, in ms. */
const HOLD_DELAY = 300;
/** Gap between repeats once it has, in ms — roughly 20 a second. */
const REPEAT_INTERVAL = 50;
/**
 * Fraction of a click's step that one repeat applies.
 *
 * A held button fires ~20 times a second, so each tick has to be much smaller
 * than a click or a moment's hold would fling the image across the frame. At
 * this factor a full second of holding travels about three clicks' worth, which
 * reads as a smooth glide rather than a jump.
 */
export const HOLD_STEP_FACTOR = 0.15;

export interface PressAndHoldHandlers {
  onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  /**
   * Wraps the button's own tap handler, swallowing the click that follows a
   * hold.
   *
   * Releasing after a hold still raises a click — the browser has no idea the
   * press meant something else — and letting it through would tack a full step
   * onto the end of every glide. Only the tap that never became a hold is
   * passed on.
   */
  onClick: (tap: () => void) => void;
}

/**
 * Press-and-hold repeat for a stepping control.
 *
 * Covers only the *hold*: the button keeps its ordinary `onClick` for the tap,
 * and this adds the repeat that follows when the press is held past
 * `HOLD_DELAY`. Splitting it that way keeps the tap working for keyboards,
 * screen readers and synthetic clicks, none of which emit pointer events.
 *
 * Each repeat applies a fraction of a click's step, so a control can be nudged
 * precisely or run continuously without becoming two different gestures.
 *
 * The repeat stops on release, on the pointer leaving the button, and on
 * cancellation — that last one matters because a touch that turns into a scroll
 * fires neither up nor leave, and the timer would otherwise run forever.
 *
 * Returns handlers rather than taking a ref: the caller spreads them onto the
 * button, so this hook drives any number of buttons without knowing about any
 * of them.
 */
export function usePressAndHoldRepeat(
  /** Runs once per repeat tick, with the reduced `stepFactor`. */
  onStep: (stepFactor: number) => void,
): PressAndHoldHandlers {
  /* Timers are held in refs, not state: they are not rendered, and writing them
     to state would re-render on every tick of a running repeat. */
  const delayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* Read through a ref so the handlers below stay stable even when the caller
     passes a fresh closure each render — an interval capturing a stale `onStep`
     would keep stepping the transform it saw when the press began. */
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  /* Whether the press now ending ever became a hold.

     Set when the repeat starts and read by the click that follows the release,
     which is the only way to tell a tap from the tail of a glide — both raise an
     identical click event. Not state: it is written and read within one gesture
     and must never trigger a render. */
  const didRepeatRef = useRef(false);

  const stop = useCallback(() => {
    if (delayRef.current !== null) {
      clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /* A repeat outliving its button would step a transform nothing is showing —
     reachable whenever a tool is switched off mid-press, which unmounts the
     button without ever firing pointerup. */
  useEffect(() => stop, [stop]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      /* Secondary buttons open menus rather than acting, and a context menu
         swallows the release that would have stopped the repeat. */
      if (event.button !== 0) return;

      /* Any press supersedes one still running — without this a second press
         before the first cleared would leave two intervals stepping at once. */
      stop();
      /* A fresh gesture, not yet a hold: cleared here rather than on release so
         the flag describes the press being started, not the one before it. */
      didRepeatRef.current = false;

      /* No step fired here: the button keeps its own `onClick` for the tap, so
         a press that stays a tap is counted exactly once, by that click. Firing
         here as well would double every click, and would also leave the keyboard
         and assistive-tech routes unserved — they raise a click with no pointer
         event at all. */
      delayRef.current = setTimeout(() => {
        delayRef.current = null;
        intervalRef.current = setInterval(() => {
          didRepeatRef.current = true;
          onStepRef.current(HOLD_STEP_FACTOR);
        }, REPEAT_INTERVAL);
      }, HOLD_DELAY);
    },
    [stop],
  );

  /* The click that ends a hold is swallowed; a plain tap is passed through.

     The flag is *not* cleared here — `pointerleave` also ends a hold, and the
     browser still raises a click on the button afterwards if the pointer wanders
     back before release. Clearing on the next `pointerdown` instead means every
     such trailing click is caught, and the flag is only ever reset by a genuinely
     new gesture. */
  const onClick = useCallback((tap: () => void) => {
    if (didRepeatRef.current) return;
    tap();
  }, []);

  return {
    onPointerDown,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick,
  };
}
