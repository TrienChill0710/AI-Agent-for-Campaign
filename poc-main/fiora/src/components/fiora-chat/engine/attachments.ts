import {
  ACCEPTED_IMAGE_INPUT,
  ACCEPTED_TYPES,
  MOCKUP_MAX_FILE_SIZE,
} from '@/constants/format.constant';
import { createFileValidator } from '@/utils/fileValidation.util';

/** Provisional limits (not final): PNG / JPG / WEBP, 10 MB each, 10 images per message. */
export const MAX_IMAGES = 10;
export const IMAGE_INPUT_ACCEPT = ACCEPTED_IMAGE_INPUT;

export const validateImage = createFileValidator({
  acceptedTypes: ACCEPTED_TYPES,
  maxFileSize: MOCKUP_MAX_FILE_SIZE,
  typeLabel: 'PNG, JPG or WEBP',
});

/** Provisional model names. */
export const FIORA_MODELS = ['Fiora Fast', 'Fiora Pro', 'Fiora Max'] as const;
export type FioraModel = (typeof FIORA_MODELS)[number];

export interface CanvasLayer {
  id: string;
  name: string;
}

/** One chip for the canvas selection: the layer name, or "N layers selected". */
export function layerChipLabel(layers: CanvasLayer[]): string | null {
  if (layers.length === 0) return null;
  if (layers.length === 1) return layers[0].name;
  return `${layers.length} layers selected`;
}

/** Splits incoming files into the ones that still fit and how many were dropped. */
export function takeWithinLimit<T>(incoming: T[], current: number, max = MAX_IMAGES) {
  const room = Math.max(0, max - current);
  return { accepted: incoming.slice(0, room), overflow: Math.max(0, incoming.length - room) };
}
