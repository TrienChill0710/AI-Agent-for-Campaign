import { CirclePlus, Flower, ImagePlus, Layers, Smile, SwatchBook, Type } from 'lucide-react';
import type { ArtworkLayoutRect } from '@/hooks/artwork/editor/useArtworkLayout';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

export const DEFAULT_ARTWORK_CAMERA: ArtworkLayoutCamera = { x: 0, y: 0, zoom: 1 };
export const ARTWORK_HAND_TOOL = 'hand';

export const TEXT_SELECTION_HANDLE_MARGIN = 8;
export const TEXT_FONT_SIZE_MAX = 1000;
export const TEXT_SCALE_SIZE_MIN = 8;

// Smallest content size a resize may shrink the box to, in board-local px.
export const MIN_TEXT_CONTENT_SIZE = 10;

/** Maximum allowed dimension (px) for a layout side. TODO: confirm final value with tech team. */
// export const ARTWORK_MAX_DIMENSION = 8000;

/** Base reference for zoom percentage on toolbar. Previously 100% = 1:1
 * (camera.zoom = 1). Changed to 100% = 1:10 (camera.zoom = 0.1).
 *  - Display:   percent = camera.zoom / ARTWORK_ZOOM_BASE_100 * 100
 *  - Select %:  camera.zoom = percent / 100 * ARTWORK_ZOOM_BASE_100
 * Only affects how % is calculated/displayed, not position or data.
 */
export const ARTWORK_ZOOM_BASE_100 = 0.1;

/** Min/max camera.zoom. 25% display (= 0.025) is the minimum zoom-out allowed, to prevent fit from making canvas too small/distant. */
export const ARTWORK_MIN_ZOOM = ARTWORK_ZOOM_BASE_100 * 0.25; // 25% → 0.025
export const ARTWORK_MAX_ZOOM = 4; // 4000%

/** On-screen size (px) of the add-layout edge button. */
export const KNOT_SIZE = 40;

export const SELECTION_STROKE_WIDTH = 1;
export const SELECTION_OVERLAY_BORDER_COLOR = '#1188ff';
export const SELECTION_OVERLAY_FILL_COLOR = 'rgba(17, 136, 255, 0.1)';
export const LAYOUT_CREATION_BLOCKED_TOAST = 'No space to create a new layout.';
/** Max number of boards a single artwork can hold — extra create/duplicate attempts show a toast. */
export const MAX_ARTWORK_LAYOUTS = 30;
export const MAX_LAYOUT_CREATED_TOAST = `You can create up to ${MAX_ARTWORK_LAYOUTS} layouts.`;
/** Paste blocked: every layout on a page shares the page size, so a copied layout of another size can't land there. */
export const LAYOUT_PASTE_SIZE_MISMATCH_TOAST =
  'Layouts on a single page must all be the same size';
/** Client-side cap on pages per artwork — add/duplicate past it toasts instead of calling the API. */
export const MAX_ARTWORK_PAGES = 20;
export const MAX_PAGES_REACHED_TOAST = `You can create up to ${MAX_ARTWORK_PAGES} pages per artwork.`;

/** Success toasts confirming a page operation the server has accepted. */
export const PAGE_SUCCESS_TOAST = {
  add: 'Page added',
  rename: 'Page renamed',
  duplicate: 'Page duplicated',
  delete: 'Page deleted',
} as const;

/** Success toasts for creating / detaching shared layers (count-aware). */
export const sharedLayersCreatedToast = (count: number): string =>
  count === 1 ? 'Shared layer created' : `${count} shared layers created`;
export const layersDetachedToast = (count: number): string =>
  count === 1 ? 'Layer detached' : `${count} layers detached`;

export const INITIAL_ARTWORK_VIEWPORT_RECT: ArtworkLayoutRect = {
  x: 438,
  y: 40,
  width: 500,
  height: 500,
};

export const ARTWORK_TOOL_GROUPS = [
  [
    { label: 'Text', icon: Type },
    { label: 'Image', icon: ImagePlus },
    { label: 'Vector', icon: Flower },
    { label: 'More', icon: CirclePlus },
  ],
  [
    { label: 'Object', icon: Smile },
    { label: 'Styles', icon: SwatchBook },
  ],
  [{ label: 'Layer', icon: Layers }],
];

export const ARTWORK_LAYOUT_DIRECTIONS: ArtworkLayoutDirection[] = [
  'top',
  'right',
  'bottom',
  'left',
];

export const ARTWORK_EDGE_BUTTON_CLASSES: Record<ArtworkLayoutDirection, string> = {
  top: 'absolute left-1/2 h-10 w-10 -ml-5 cursor-pointer transition-opacity',
  right: 'absolute top-1/2 h-10 w-10 -mt-5 cursor-pointer transition-opacity',
  bottom: 'absolute left-1/2 h-10 w-10 -ml-5 cursor-pointer transition-opacity',
  left: 'absolute top-1/2 h-10 w-10 -mt-5 cursor-pointer transition-opacity',
};
