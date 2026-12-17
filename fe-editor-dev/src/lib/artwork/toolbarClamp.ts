/**
 * Viewport clamping for floating toolbars.
 *
 * Floating toolbars follow a board-local anchor that gets converted to screen
 * space (`screen = camera + anchor * zoom`). Without clamping, panning the
 * selected object/board outside the visible viewport drags the toolbar along
 * with it, off-screen. These helpers keep the toolbar's visual box inside the
 * viewport rect, accounting for the element's own transform
 * (`translateX(-50%) translateY(-100%)` centering plus the live drag delta)
 * before clamping, so it stays flush against the nearest edge instead of
 * bleeding off-screen.
 *
 * When the selection rect is provided, a clamped toolbar that would land on
 * top of its own selection is flipped below it instead (mirror placement with
 * a gap), so the toolbar never covers the layer/layout it belongs to. When
 * neither slot fits, the edge-pinned placement is kept (best effort).
 */

export type ToolbarClampMode = 'shell' | 'selection';

export interface ViewportBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Screen-space rect (pre-drag frame) of the selection a toolbar must not cover. */
export interface ToolbarSelectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ToolbarMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Chrome-safe inset around the viewport that clamped toolbars must respect.
 * The top inset clears the floating top navigation (72px) and the bottom inset
 * clears the bottom bars (bottom strip at 96px + 64px tall), which overlay the
 * canvas viewport.
 */
export const TOOLBAR_VIEWPORT_MARGIN: ToolbarMargin = {
  top: 84,
  right: 12,
  bottom: 172,
  left: 12,
};

export interface ClampToolbarToViewportInput {
  /** Raw anchor screen position (already converted from board space). */
  left: number;
  top: number;
  /**
   * Which transform the element applies on top of `left`/`top`:
   * 'shell' translates by (-50% width, -100% height), 'selection' by
   * (-50% width) only.
   */
  mode: ToolbarClampMode;
  /** Element size; clamping is skipped while it is 0 (first paint / unmounted). */
  width: number;
  height: number;
  /** Current camera zoom — drag deltas are stored in board px and scaled by zoom. */
  zoom: number;
  /** Live drag delta (board px) applied via the `--drag-dx/dy` CSS variables. */
  dragX?: number;
  dragY?: number;
  viewport: ViewportBounds | null;
  /** Overrides for the chrome-safe default insets. */
  margin?: Partial<ToolbarMargin>;
  /**
   * Screen-space rect of the selection (layer/layout) the toolbar belongs to.
   * When the above placement would cover it, the toolbar flips below instead.
   */
  selection?: ToolbarSelectionRect | null;
  /** Screen-space gap kept under the selection when the toolbar flips below it. */
  flipGap?: number;
  /**
   * Screen-space gap for the last-resort side placement: when the toolbar fits
   * neither above nor below the selection it is placed left, then right of it.
   */
  sideGap?: number;
  /** Height of content the element draws above its own box (e.g. a floating label); it counts as part of the toolbar when checking overlaps. */
  extentTop?: number;
  /** Screen-space rects (pre-drag frame, like `selection`) the toolbar must not cover either. */
  obstacles?: readonly ToolbarSelectionRect[];
}

function clampNumber(value: number, min: number, max: number): number {
  // Degenerate bounds (toolbar wider than the viewport): center it instead of
  // letting width overflow one side.
  if (max < min) return (min + max) / 2;
  return Math.min(Math.max(value, min), max);
}

function resolveMargin(margin?: Partial<ToolbarMargin>): ToolbarMargin {
  return { ...TOOLBAR_VIEWPORT_MARGIN, ...margin };
}

function shiftRect(rect: ToolbarSelectionRect, dx: number, dy: number): ToolbarSelectionRect {
  return { left: rect.left + dx, top: rect.top + dy, width: rect.width, height: rect.height };
}

function rectsIntersect(a: ToolbarSelectionRect, b: ToolbarSelectionRect): boolean {
  return (
    a.left < b.left + b.width &&
    a.left + a.width > b.left &&
    a.top < b.top + b.height &&
    a.top + a.height > b.top
  );
}

/**
 * Clamp a toolbar's visual box inside the viewport and return the adjusted
 * `left`/`top` anchor. Returns the input unchanged when the viewport or the
 * element size is unknown, so the very first paint can never teleport.
 *
 * When `selection` is provided and the above placement would cover it, the
 * toolbar is flipped below the selection instead (centered, with `flipGap`
 * clearance), keeping the layer/layout visible. If that slot is also covered,
 * the edge-pinned above result is kept (best effort — e.g. a selection taller
 * than the viewport leaves no room anywhere).
 */
export function clampToolbarToViewport(input: ClampToolbarToViewportInput): {
  left: number;
  top: number;
} {
  const {
    left,
    top,
    mode,
    width,
    height,
    zoom,
    dragX = 0,
    dragY = 0,
    viewport,
    selection,
    flipGap,
    sideGap,
    extentTop = 0,
    obstacles = [],
  } = input;
  if (!viewport || width <= 0 || height <= 0) return { left, top };

  const margin = resolveMargin(input.margin);
  const vpLeft = viewport.left + margin.left;
  const vpTop = viewport.top + margin.top;
  const vpRight = viewport.left + viewport.width - margin.right;
  const vpBottom = viewport.top + viewport.height - margin.bottom;

  // The visible box: the element is shifted by (-50% width, -100% height)
  // (shell) or (-50% width) (selection) from the raw anchor, plus the drag
  // delta scaled into screen px.
  const dragScreenX = dragX * zoom;
  const dragScreenY = dragY * zoom;
  const translateY = mode === 'shell' ? -height : 0;
  const visualLeft = left - width / 2 + dragScreenX;
  const visualTop = top + translateY + dragScreenY;

  const clampedLeft = clampNumber(visualLeft, vpLeft, vpRight - width);
  const clampedTop = clampNumber(visualTop, vpTop, vpBottom - height);

  const aboveLeft = clampedLeft + width / 2 - dragScreenX;
  const aboveTop = clampedTop - translateY - dragScreenY;

  // Flip below the selection instead of covering it. The drag delta moves the
  // toolbar and the selection together, so both are shifted into the same
  // post-drag frame before intersecting.
  if (selection && flipGap !== undefined) {
    const sel = shiftRect(selection, dragScreenX, dragScreenY);
    const blockers = [sel, ...obstacles.map((rect) => shiftRect(rect, dragScreenX, dragScreenY))];
    const isBlocked = (boxLeft: number, boxTop: number) => {
      const box: ToolbarSelectionRect = {
        left: boxLeft,
        top: boxTop - extentTop,
        width,
        height: height + extentTop,
      };
      return blockers.some((blocker) => rectsIntersect(box, blocker));
    };
    if (isBlocked(clampedLeft, clampedTop)) {
      const centeredTop = clampNumber(
        sel.top + sel.height / 2 - height / 2,
        vpTop,
        vpBottom - height,
      );
      const candidates: Array<[number, number]> = [
        [
          clampNumber(sel.left + sel.width / 2 - width / 2, vpLeft, vpRight - width),
          clampNumber(sel.top + sel.height + flipGap, vpTop, vpBottom - height),
        ],
      ];
      if (sideGap !== undefined) {
        for (const sideLeft of [sel.left - sideGap - width, sel.left + sel.width + sideGap]) {
          candidates.push([clampNumber(sideLeft, vpLeft, vpRight - width), centeredTop]);
        }
      }
      for (const [candidateLeft, candidateTop] of candidates) {
        if (!isBlocked(candidateLeft, candidateTop)) {
          return {
            left: candidateLeft + width / 2 - dragScreenX,
            top: candidateTop - translateY - dragScreenY,
          };
        }
      }
    }
  }

  return { left: aboveLeft, top: aboveTop };
}
