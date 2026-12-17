const PERSONALIZE_IMAGE_DIR = '/images/image-layer/personalize';

export const PERSONALIZE_PHOTO_EFFECTS = [
  { id: 'watercolor', label: 'Watercolor', thumbnail: `${PERSONALIZE_IMAGE_DIR}/watercolor.png` },
  {
    id: 'pencil_drawing',
    label: 'Pencil drawing',
    thumbnail: `${PERSONALIZE_IMAGE_DIR}/pencil-drawing.png`,
  },
] as const;

export const PERSONALIZE_PHOTO_TOOLS = [
  {
    id: 'remove_background',
    label: 'Remove background',
    thumbnail: `${PERSONALIZE_IMAGE_DIR}/remove-background.png`,
  },
  {
    id: 'face_cut_out',
    label: 'Face cut-out',
    thumbnail: `${PERSONALIZE_IMAGE_DIR}/face-cut-out.png`,
  },
] as const;

export type PersonalizePhotoEffectId = (typeof PERSONALIZE_PHOTO_EFFECTS)[number]['id'];
export type PersonalizePhotoToolId = (typeof PERSONALIZE_PHOTO_TOOLS)[number]['id'];

export const BUYER_PREVIEW_INFO_TEXT =
  'Preview how buyers will see and personalize this element in your store. The final storefront may look slightly different.';

export const PERSONALIZE_DIMMED_LAYER_OPACITY = 0.4;

export const BUYER_PREVIEW_FRAME_SELECTOR = '[data-buyer-preview]';
export const BUYER_PREVIEW_MOVE_EVENT = 'artwork:buyer-preview-move';

export const BUYER_PREVIEW_STAGE_SIZE = 250;
export const BUYER_PREVIEW_BOARD_GAP = 24;
// Height of the "Buyer preview" header row inside the card (above its divider).
export const BUYER_PREVIEW_HEADER_HEIGHT = 44;
export const BUYER_PREVIEW_CARD_PADDING = 16;
export const BUYER_PREVIEW_SCROLL_MAX_HEIGHT = 518;
export const BUYER_PREVIEW_DYNAMIC_MAX_HEIGHT =
  BUYER_PREVIEW_HEADER_HEIGHT + BUYER_PREVIEW_CARD_PADDING * 2 + BUYER_PREVIEW_SCROLL_MAX_HEIGHT;
export const BUYER_PREVIEW_REFERENCE_LAYOUT_HEIGHT = 500;

export const PERSONALIZE_SWITCHER_GAP = 36;
export const PERSONALIZE_SWITCHER_LABEL_HEIGHT = 24;
export const PERSONALIZE_SWITCHER_HEIGHT = 32;
