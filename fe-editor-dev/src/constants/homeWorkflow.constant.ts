import type { CursorStop, Step, WorkflowStepId } from '@/interfaces/home.interface';
import routers from '@/constants/router.constant';

/**
 * Home workflow diagram — Figma 432:16170.
 *
 * Every position below is expressed in this frame and converted to a
 * percentage at render time, so the block keeps its proportions when it is
 * scaled down to fit a narrow viewport.
 */
export const WORKFLOW_FRAME = { w: 1132, h: 528 };

/** Stepper rows, matching the five Figma screens. */
export const STEPS: Step[] = [
  { id: 'build', label: 'Build your assets with Fiora' },
  { id: 'setup', label: 'Setup your campaign' },
  { id: 'artwork', label: 'Create Artwork', child: true, href: routers.artwork.router },
  { id: 'mockup', label: 'Create Mockup', child: true, href: routers.mockup.router },
  { id: 'campaign', label: 'Setup Campaign', child: true, href: routers.campaign.router },
  { id: 'orders', label: 'Manage orders', href: routers.listOrder.router },
];
export const CAMPAIGN_STEPS: WorkflowStepId[] = ['artwork', 'mockup', 'campaign'];
export const ILLUSTRATED_STEPS: WorkflowStepId[] = ['artwork', 'mockup', 'campaign', 'orders'];

/**
 * Shared look of every stepper row (Figma 432:16172 > nav-item): 40 tall,
 * fully rounded, 10/16 padding.
 */
export const PILL = 'flex h-10 items-center rounded-full px-4 whitespace-nowrap';

/** Figma: button-icon 36x36, a circle beside the active pill. */
export const ARROW =
  'flex size-9 shrink-0 items-center justify-center rounded-full bg-(--background-neutral-strong) text-(--content-others-inverse)';

/**
 * One spring for the whole stepper.
 *
 * Rows and the pill must share it and both be driven by motion. Mixing a CSS
 * transition on the container with motion's layout on the pill makes motion
 * measure a box that is still resizing, and the pill stutters.
 */
export const STEPPER_SPRING = { type: 'spring', stiffness: 380, damping: 34 } as const;

/** Figma "connector": 12x12 ring with a 4x4 dot, marking a sub-step. */

/** Shared entrance for every floating element on top of the shirt. */
export const FLOAT_IN = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
} as const;

export const ARTWORK_TOOLBAR = { x: 367, y: 20, w: 110, h: 262 };
export const ARTWORK_CARD = { x: 474, y: 40, w: 448, h: 448 };

export interface ArtworkObject {
  name: string;
  alt: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  w: number;
  h: number;
  delay: number;
  floatDuration: number;
}

/**
 * Create Artwork replay cycle.
 *
 * All five pieces show up outside the artwork and hold for ARTWORK_LEAD_IN,
 * then fly in over three beats — hat + laptop, then the face, then the ball
 * and the cup — each waiting for the previous beat to land. The spring needs
 * ~0.75s per trip, so the beats sit 0.8s apart: the last pair leaves at
 * 2.2s and lands at 2.95s, and only then does the artwork come up to full.
 */
export const ARTWORK_CYCLE_MS = 7000;
export const ARTWORK_DIM_OPACITY = 0.3;
/** Beat where all five pieces simply sit outside, before the first pair moves. */
export const ARTWORK_LEAD_IN = 0.6;
export const ARTWORK_REVEAL_DELAY = 3.1;
export const ARTWORK_REVEAL_DURATION = 0.4;

/** Travel of a piece into its slot. Soft and slow enough to follow by eye. */
export const ARTWORK_SPRING = { type: 'spring', stiffness: 100, damping: 20 } as const;

export const ARTWORK_OBJECTS: ArtworkObject[] = [
  {
    name: 'turban',
    alt: 'Khăn trùm đầu tách khỏi artwork',
    from: { x: 672, y: 169 },
    to: { x: 934, y: 90 },
    w: 172,
    h: 224,
    delay: 0,
    floatDuration: 3.8,
  },
  {
    name: 'lap',
    alt: 'Máy tính tách khỏi artwork',
    from: { x: 487.8, y: 271.9 },
    to: { x: 260, y: 230 },
    w: 179.7,
    h: 179.7,
    delay: 0,
    floatDuration: 4.2,
  },
  {
    name: 'face',
    alt: 'Khuôn mặt tách khỏi artwork',
    from: { x: 661, y: 208 },
    to: { x: 931, y: 281 },
    w: 118,
    h: 118,
    delay: 0.8,
    floatDuration: 3.4,
  },
  {
    name: 'cafe',
    alt: 'Cốc cà phê tách khỏi artwork',
    from: { x: 596, y: 347.5 },
    to: { x: 364, y: 393 },
    w: 84,
    h: 125,
    delay: 1.6,
    floatDuration: 4,
  },
  {
    name: 'bubble',
    alt: 'Bong bóng kẹo cao su tách khỏi artwork',
    from: { x: 656, y: 261 },
    to: { x: 870, y: 369 },
    w: 60,
    h: 60,
    delay: 1.6,
    floatDuration: 3.6,
  },
];

/** Position a layer absolutely from its coordinates in the 1132x528 frame. */

export const ORDER_TABLE = { x: 382.6, w: 663.8, firstRowY: 162.2, rowH: 45.3 };

/**
 * Vertical centre of order-table row `i`.
 *
 * Kept here rather than in the util module: `CURSOR_PATH` below calls it at
 * module scope, and importing it from the utils — which already import this
 * file — is a cycle that leaves it in the temporal dead zone at load time.
 */
const rowCenterY = (i: number) => ORDER_TABLE.firstRowY + (i + 0.5) * ORDER_TABLE.rowH;

export const SEARCH_FIELD = { x: 382.5, y: 103.5, w: 143.8, h: 21.3 };
export const DATE_FILTER = { x: 933.7, y: 103.5, w: 112.5, h: 21.3 };
export const SEARCH_TEXT = { x: 403, y: 105.5, w: 121, h: 17 };

export const WINDOW_LAYER = { x: 369, y: 32, w: 691, h: 464 };
export const POPOVER_LAYER = { x: 654, y: 248, w: 469.6, h: 189 };

/** First accessory slot and the step between them. */
export const HAT = { x: 706.8, y: 332.2, size: 52, gap: 62.4 };
export const HAT_COUNT = 6;
export const HAT_CYCLE_MS = 1200;

export const CONNECTORS = [
  // artwork -> detect
  { x: 266, y: 334, w: 48, h: 5, d: 'M0 4C20.0883 4 27.9117 0.5 48 0.5' },
  // detect -> generate
  { x: 458, y: 312, w: 45, h: 23, d: 'M0 22.5C20.6983 22.5 24.3017 0.5 45 0.5' },
  // generate -> output
  { x: 709, y: 294, w: 46, h: 19, d: 'M0 18.5C20.4783 18.5 25.5217 0.5 46 0.5' },
];

export const CONNECTOR_DELAYS = [0.15, 0.4, 0.65];

export const SEARCH_QUERY = 'Jane Cooper';
export const TYPE_SPEED_MS = 85;

/** One stop on the demo cursor's route. */

/** Where the demo cursor goes, and what it does there. */
export const CURSOR_PATH: CursorStop[] = [
  { x: 700, y: rowCenterY(2), hold: 700, row: 2 },
  { x: 454, y: 114, hold: 2600, click: true, focus: SEARCH_FIELD, typing: true },
  { x: 990, y: 114, hold: 1300, click: true, focus: DATE_FILTER },
  { x: 640, y: rowCenterY(0), hold: 800, row: 0 },
];
