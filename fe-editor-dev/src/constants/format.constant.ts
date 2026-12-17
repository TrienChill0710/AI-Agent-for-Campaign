export const MAX_IMAGES = 200;
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
/** Mockup scope (product photo + test/design image on print area): 10MB. Artwork editor stays 5MB. */
export const MOCKUP_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MOCKUP_MAX_IMAGES = 20;
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const ACCEPTED_IMAGE_INPUT = 'image/png,image/jpeg,image/webp';
export const ACCEPTED_IMAGE_WITH_EXTENSIONS =
  '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';

export const ZOOM_LEVELS = [25, 50, 75, 100, 150, 200];
export const MIN_ZOOM = ZOOM_LEVELS[0];
export const MAX_ZOOM = ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
