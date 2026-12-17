/**
 * Send-scroll rules for the Fiora chat, kept pure so they can be tested.
 *
 * The chat only moves when it has to. A new message stays where it lands as
 * long as there is still enough empty room under it for the reply (at least
 * SEND_MIN_ROOM_RATIO of the viewport). Only when it lands too low does it
 * glide up to ~42% of the viewport. The messages keep a min-height down to the
 * bottom of that view, so the position is reachable, the page never shrinks
 * under the view, and nothing is ever force-scrolled.
 */

/** Where the newest user message settles, as a share of the viewport height. */
export const SEND_ANCHOR_RATIO = 0.42;
/** Free room (share of the viewport) under the new message below which it glides up. Lower = later. */
export const SEND_MIN_ROOM_RATIO = 0.15;
/** Glide duration for the send scroll (spec: 400–500ms, ease-out). */
export const SEND_SCROLL_MS = 450;

export interface ScrollBox {
  /** Top of the message, measured from the top of the scroll content. */
  anchorTop: number;
  /** Height of the message. */
  anchorHeight: number;
  scrollTop: number;
  viewportHeight: number;
}

/**
 * scrollTop that puts the message at the anchor line, or null to stay put:
 * when it is already above the line, or when there is still enough room under
 * it for the reply.
 */
export function sendScrollTarget(
  { anchorTop, anchorHeight, scrollTop, viewportHeight }: ScrollBox,
  ratio = SEND_ANCHOR_RATIO,
): number | null {
  const line = viewportHeight * ratio;
  const onScreenTop = anchorTop - scrollTop;
  if (onScreenTop <= line) return null;
  const roomBelow = viewportHeight - (onScreenTop + anchorHeight);
  if (roomBelow >= viewportHeight * SEND_MIN_ROOM_RATIO) return null;
  return anchorTop - line;
}

/** Gentle ease-out (cubic), matching the chat's glide feel. */
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
