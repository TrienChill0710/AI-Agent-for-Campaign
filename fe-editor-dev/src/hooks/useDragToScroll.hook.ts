import { useLayoutEffect } from 'react';

const DRAG_CLASS = 'drag-scroll';
const THUMB_CLASS = 'ts-thumb';

const MIN_BAR_HEIGHT = 24;
const RESCAN_DEBOUNCE_MS = 80;

const SCROLLABLE_OVERFLOWS = new Set(['auto', 'scroll', 'overlay']);

/**
 * Container được xem là scrollable dựa trên overflow style (auto/scroll/overlay),
 * không đo scrollWidth/scrollHeight. Đo client area sẽ tự đảo trạng thái: ẩn
 * scrollbar (drag-scroll → scrollbar-width: none) làm clientHeight tăng, khiến
 * điều kiện `scrollHeight > clientHeight` đổi — tạo loop giật/shift liên tục.
 */
function scrollableAxes(el: HTMLElement): { x: boolean; y: boolean } {
  const style = getComputedStyle(el);
  return {
    x: SCROLLABLE_OVERFLOWS.has(style.overflowX),
    y: SCROLLABLE_OVERFLOWS.has(style.overflowY),
  };
}

/** Marks every scrollable container so CSS hides its native bar. */
function markScrollContainers() {
  const elements = document.querySelectorAll<HTMLElement>('*');
  for (const el of elements) {
    const { x, y } = scrollableAxes(el);
    el.classList.toggle(DRAG_CLASS, x || y);
  }
}

/** Thumb geometry for a scroll container, or null when there is nothing to scroll. */
function thumbMetrics(el: HTMLElement, rect: DOMRect) {
  if (rect.height <= 0 || el.scrollHeight <= el.clientHeight) return null;
  const ratio = el.clientHeight / el.scrollHeight;
  const barHeight = Math.max(MIN_BAR_HEIGHT, rect.height * ratio);
  const range = el.scrollHeight - el.clientHeight;
  return {
    barHeight,
    range,
    progress: Math.min(1, el.scrollTop / range),
    trackStart: rect.top + 4,
    trackSpan: Math.max(0, rect.height - barHeight - 8),
  };
}

/**
 * Custom overlay scrollbar (Figma-style): the native bar is hidden on marked
 * containers (`scrollbar-width: none` — zero layout space in every engine), so
 * a scrollbar can never appear/disappear and shift content. A single body-level
 * `.ts-thumb` is positioned with `position: fixed` measured from
 * `getBoundingClientRect` on the hovered container, overlaying it like macOS
 * without touching any component DOM. Hovering the thumb shows a grab hand;
 * dragging it scrolls the container in the natural direction (thumb down =
 * content down).
 */
export function useDragToScroll() {
  useLayoutEffect(() => {
    markScrollContainers();

    const thumb = document.createElement('div');
    thumb.className = THUMB_CLASS;
    thumb.setAttribute('aria-hidden', 'true');
    thumb.setAttribute('data-react-aria-top-layer', 'true');
    document.body.appendChild(thumb);

    let current: HTMLElement | null = null;

    const hideThumb = () => thumb.classList.remove('is-visible');

    const placeThumb = () => {
      if (!current) return;
      const rect = current.getBoundingClientRect();
      const metrics = thumbMetrics(current, rect);
      if (!metrics) {
        hideThumb();
        return;
      }
      const y = metrics.trackStart + metrics.progress * metrics.trackSpan;
      thumb.style.height = `${metrics.barHeight}px`;
      thumb.style.transform = `translate3d(${rect.right - 8}px, ${y}px, 0)`;
      thumb.classList.add('is-visible');
    };

    const onScrolled = () => placeThumb();

    const attach = (el: HTMLElement) => {
      if (current === el) {
        placeThumb();
        return;
      }
      if (current) current.removeEventListener('scroll', onScrolled);
      current = el;
      current.addEventListener('scroll', onScrolled, { passive: true });
      placeThumb();
    };

    const detach = () => {
      if (!current) return;
      current.removeEventListener('scroll', onScrolled);
      current = null;
      hideThumb();
    };

    // First scrollable ancestor under the pointer. Starting from the innermost
    // element, lazily mark a container that just became scrollable so its bar
    // hides instantly instead of waiting for the next rescan. The thumb only
    // attaches to a container that actually overflows — an `overflow: auto`
    // box whose content still fits must not swallow its scrollable parent.
    const scrollableAt = (target: EventTarget | null): HTMLElement | null => {
      let node: Element | null = target instanceof Element ? target : null;
      while (node && !(node instanceof HTMLElement)) node = node.parentElement;
      let el = node as HTMLElement | null;
      while (el && el !== document.body) {
        const axes = scrollableAxes(el);
        if (axes.x || axes.y) {
          el.classList.add(DRAG_CLASS);
          if (el.scrollHeight > el.clientHeight + 1) return el;
        }
        el = el.parentElement;
      }
      return null;
    };

    const scrollableBeneathLayer = (): HTMLElement | null => {
      if (!pointer) return null;
      let best: HTMLElement | null = null;
      let bestArea = Infinity;
      for (const el of document.querySelectorAll<HTMLElement>(`[role="dialog"] .${DRAG_CLASS}`)) {
        if (el.scrollHeight <= el.clientHeight + 1) continue;
        const rect = el.getBoundingClientRect();
        const inside =
          pointer.x >= rect.left &&
          pointer.x <= rect.right &&
          pointer.y >= rect.top &&
          pointer.y <= rect.bottom;
        if (inside && rect.width * rect.height < bestArea) {
          best = el;
          bestArea = rect.width * rect.height;
        }
      }
      return best;
    };

    let draggingThumb = false;
    let pointer: { x: number; y: number } | null = null;

    // Show the thumb on the container under the pointer. The thumb itself is a
    // body-level element, so hovering it keeps the current container attached.
    const syncHover = (target: EventTarget | null) => {
      if (draggingThumb) return;
      if (target === thumb) {
        if (current) attach(current);
        return;
      }
      const scroller = scrollableAt(target) ?? scrollableBeneathLayer();
      if (scroller) attach(scroller);
      else detach();
    };

    const onMouseMove = (event: MouseEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      syncHover(event.target);
    };

    const syncHoverAtPointer = () => {
      if (!current || !pointer) return;
      const target = document
        .elementsFromPoint(pointer.x, pointer.y)
        .find((element) => element !== thumb);
      syncHover(target ?? null);
    };

    // Dragging the thumb scrolls the container in the natural direction:
    // thumb down = content down (= scrollTop increases).
    const onThumbPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (!current) return;
      const el = current;
      const metrics = thumbMetrics(el, el.getBoundingClientRect());
      if (!metrics) return;

      const clamp = (value: number, min: number, max: number) =>
        Math.min(Math.max(value, min), max);
      const { barHeight, range, trackStart, trackSpan } = metrics;

      draggingThumb = true;
      thumb.classList.add('is-dragging');
      document.body.classList.add('drag-scroll-active');

      const onPointerMove = (moveEvent: PointerEvent) => {
        const mid = clamp(
          moveEvent.clientY,
          trackStart + barHeight / 2,
          trackStart + trackSpan + barHeight / 2,
        );
        const progress = trackSpan > 0 ? (mid - trackStart - barHeight / 2) / trackSpan : 0;
        el.scrollTop = progress * range;
        placeThumb();
      };

      const endDrag = () => {
        draggingThumb = false;
        thumb.classList.remove('is-dragging');
        document.body.classList.remove('drag-scroll-active');
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    };

    let rescanTimer: number | undefined;
    const scheduleRescan = () => {
      window.clearTimeout(rescanTimer);
      rescanTimer = window.setTimeout(() => {
        markScrollContainers();
        syncHoverAtPointer();
        if (current) placeThumb();
      }, RESCAN_DEBOUNCE_MS);
    };

    const observer = new MutationObserver(scheduleRescan);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      // 'src' so image-loading containers get re-marked once meta arrives.
      attributeFilter: ['class', 'style', 'src'],
    });

    const onWindowScroll = () => {
      if (current) placeThumb();
    };
    const onWindowResize = () => {
      scheduleRescan();
      if (current) placeThumb();
    };

    window.addEventListener('scroll', onWindowScroll, { passive: true });
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    thumb.addEventListener('pointerdown', onThumbPointerDown);

    return () => {
      window.clearTimeout(rescanTimer);
      observer.disconnect();
      detach();
      thumb.remove();
      window.removeEventListener('scroll', onWindowScroll);
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('mousemove', onMouseMove);
      thumb.removeEventListener('pointerdown', onThumbPointerDown);
    };
  }, []);
}
