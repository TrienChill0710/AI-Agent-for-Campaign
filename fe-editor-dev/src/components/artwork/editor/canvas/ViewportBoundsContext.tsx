'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { BUYER_PREVIEW_FRAME_SELECTOR } from '@/constants/artworkPersonalize.constants';
import type { ViewportBounds } from '@/lib/artwork/toolbarClamp';

/** Window event fired when the canvas viewport element resizes (window resize,
 * sidebar/panel toggles). Clamped toolbars re-apply against the live rect on
 * this event, without any React re-render. */
export const VIEWPORT_BOUNDS_CHANGE_EVENT = 'artwork:viewport-bounds-change';

/**
 * Panels anchored this close (in px) to a viewport side count as "side panels".
 * The left tool rail starts 16px in and the left tool panels 92px in; a centered
 * modal or an in-canvas textarea sits further than this and must NOT truncate
 * the clamp area.
 */
export const SIDE_PANEL_ANCHOR_PROXIMITY = 160;

/** Max frames the settle loop runs after a panel mount — enough to cover the
 * ~250-300ms slide-in animation. */
export const PANEL_SETTLE_MAX_FRAMES = 30;

export interface PanelRect {
  left: number;
  right: number;
  width: number;
  height: number;
}

/**
 * Amount the clamp area must shrink on each side so a clamped toolbar stays
 * clear of the overlay panels (left tool rail/panels, right property panels).
 * Only panels hugging the viewport's own edges count; zero-size elements
 * (e.g. `display: contents` wrappers) are ignored.
 */
export function computeViewportPanelInsets(
  viewportLeft: number,
  viewportRight: number,
  panels: ReadonlyArray<PanelRect>,
  proximity: number = SIDE_PANEL_ANCHOR_PROXIMITY,
): { left: number; right: number } {
  let leftInset = 0;
  let rightInset = 0;
  for (const panel of panels) {
    if (panel.width <= 0 || panel.height <= 0) continue;
    if (panel.left - viewportLeft < proximity) {
      leftInset = Math.max(leftInset, panel.right - viewportLeft);
    }
    if (viewportRight - panel.right < proximity) {
      rightInset = Math.max(rightInset, viewportRight - panel.left);
    }
  }
  return { left: Math.max(0, leftInset), right: Math.max(0, rightInset) };
}

export function measureViewportPanelInsets(viewport: HTMLElement): { left: number; right: number } {
  const rect = viewport.getBoundingClientRect();
  const panels = Array.from(viewport.querySelectorAll('[data-panel]'))
    .filter((node) => !node.closest(BUYER_PREVIEW_FRAME_SELECTOR))
    .map((node) => node.getBoundingClientRect());
  return computeViewportPanelInsets(rect.left, rect.left + rect.width, panels);
}

interface ViewportBoundsContextValue {
  /**
   * Window-space rect of the visible canvas viewport, shrunk past the overlay
   * side panels. Floating toolbars are portal'd to `document.body` with
   * `fixed` positioning (window coordinates), so clamping against this rect
   * keeps them inside the canvas area and clear of the panels.
   */
  getViewportRect: () => ViewportBounds | null;
}

const ViewportBoundsContext = createContext<ViewportBoundsContextValue | undefined>(undefined);

export function ViewportBoundsProvider({
  viewportRef,
  children,
}: {
  viewportRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}): React.ReactElement {
  // Cached side insets: measured on viewport resize / DOM changes only, so the
  // 60fps pan path pays a single rect read, not one per panel.
  const insetsRef = useRef({ left: 0, right: 0 });
  const settleRafRef = useRef(0);

  const measureInsets = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    insetsRef.current = measureViewportPanelInsets(el);
  }, [viewportRef]);

  // The getter closure only reads the stable viewport ref and the cached
  // insets, so the context value identity is stable across renders — consumers
  // never re-render from this.
  const value = useMemo<ViewportBoundsContextValue>(
    () => ({
      getViewportRect: () => {
        const el = viewportRef.current;
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        const { left: leftInset, right: rightInset } = insetsRef.current;
        return {
          left: rect.left + leftInset,
          top: rect.top,
          width: Math.max(0, rect.width - leftInset - rightInset),
          height: rect.height,
        };
      },
    }),
    [viewportRef],
  );

  // Track the viewport element's size and wake clamped toolbars when it
  // changes. The getter reads the live rect, so consumers only need a
  // wake-up call, not the new rect. Side panels mount/unmount (and slide in
  // via motion), so DOM mutations re-measure the insets over a few frames
  // until the animation settles.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const notify = () => window.dispatchEvent(new Event(VIEWPORT_BOUNDS_CHANGE_EVENT));
    // Measure once on mount and wake clamped toolbars: without the notification
    // a toolbar that mounted before this effect would keep its pre-measure
    // position (insets 0,0) until the next resize/mutation.
    measureInsets();
    notify();
    const onViewportResize = () => {
      measureInsets();
      notify();
    };
    const ro = new ResizeObserver(onViewportResize);
    ro.observe(el);
    const onDomChange = () => {
      cancelAnimationFrame(settleRafRef.current);
      let frames = 0;
      const prev = insetsRef.current;
      let prevLeft = prev.left;
      let prevRight = prev.right;
      const tick = () => {
        measureInsets();
        notify();
        const cur = insetsRef.current;
        frames += 1;
        if (
          frames < PANEL_SETTLE_MAX_FRAMES &&
          (cur.left !== prevLeft || cur.right !== prevRight)
        ) {
          prevLeft = cur.left;
          prevRight = cur.right;
          settleRafRef.current = requestAnimationFrame(tick);
        }
      };
      settleRafRef.current = requestAnimationFrame(tick);
    };
    const mo = new MutationObserver(onDomChange);
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(settleRafRef.current);
    };
  }, [measureInsets, viewportRef.current]);

  return <ViewportBoundsContext.Provider value={value}>{children}</ViewportBoundsContext.Provider>;
}

export function useViewportBounds(): ViewportBoundsContextValue {
  const context = useContext(ViewportBoundsContext);
  if (context === undefined) {
    throw new Error('useViewportBounds must be used within a ViewportBoundsProvider');
  }
  return context;
}
