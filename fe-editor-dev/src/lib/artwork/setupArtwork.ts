import type { SetupOption } from '@/types/artwork.types';
import { type ArtworkSetupUnit, roundPhysicalValue } from '@makeit-pod/core/shared/geometry/units';

const DEFAULT_SETUP_RESOLUTION = 300;
export const MIN_SETUP_RESOLUTION = 150;
export const MAX_SETUP_RESOLUTION = 300;
export const MAX_SETUP_DIMENSION_PX = 10000;

export function sanitizeArtworkNumericInput(value: string) {
  const nextValue = value.replace(',', '.');
  if (nextValue === '') return '';

  const sanitized = nextValue.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

  return sanitized;
}

export function parseArtworkNumericInput(value: string) {
  if (value.trim() === '') return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatArtworkDisplayValue(value: number, unit: ArtworkSetupUnit) {
  if (!Number.isFinite(value)) return '';
  if (unit === 'px') return String(Math.round(value));
  return String(roundPhysicalValue(value));
}

export function formatTemplateDimension(option: SetupOption) {
  return `${option.widthPx} x ${option.heightPx} px`;
}

export function findMatchingSetupOption(
  setupOptions: SetupOption[],
  widthPx: number | null,
  heightPx: number | null,
  resolution: number | null,
) {
  if (widthPx === null || heightPx === null || resolution === null) return null;

  return (
    setupOptions.find(
      (option) =>
        option.widthPx === widthPx &&
        option.heightPx === heightPx &&
        option.resolution === resolution,
    ) ?? null
  );
}

export function getDefaultSetupResolution() {
  return DEFAULT_SETUP_RESOLUTION;
}
